import hashlib
import hmac
import os
import secrets
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal

import asyncpg
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict

from estimate import render_pdf

LOCAL = timezone(timedelta(hours=5))


def digest(password, salt=None):
    salt = salt or secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 600000)
    return salt + ":" + key.hex()


@asynccontextmanager
async def lifespan(app):
    async with asyncpg.create_pool(os.environ["DATABASE_URL"], min_size=1, max_size=6) as pool:
        app.state.pool = pool
        async with pool.acquire() as db, db.transaction():
            await db.execute(Path("schema.sql").read_text())
            if not await db.fetchval("SELECT count(*) FROM users"):
                for role, name in [("admin","Alex Admin"),("mechanic","Max Service"),("customer","Dana Demo")]:
                    await db.execute("INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)",
                                     name, role+"@drive.test", digest("Drive407!"), role)
        yield


app = FastAPI(lifespan=lifespan)


class Form(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(default="", max_length=60)
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=120)
    password: str = Field(min_length=8, max_length=128)


class Vehicle(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    vehicle: str = Field(min_length=1, max_length=80)
    issue: str = Field(min_length=1, max_length=300)
    customer: int | None = None
    slot: datetime | None = None


class Action(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    action: Literal["diagnosing","quote","approved","rejected","repair","ready","closed","call"]
    description: str = Field(default="", max_length=450)
    cost: int = Field(default=0, ge=1, le=999999999)
    quote: int | None = None


def require(condition, code="denied", status=403):
    if not condition:
        raise HTTPException(status, code)


@app.middleware("http")
async def handle_request(request: Request, call_next):
    if not request.url.path.startswith("/api/"):
        return await call_next(request)
    if request.method == "POST" and request.headers.get("x-drivepro") != "1":
        return Response(status_code=403)
    async with app.state.pool.acquire() as db:
        request.state.db = db
        user = await db.fetchrow("""SELECT id,name,email,role FROM sessions JOIN users ON user_id=id
                                  WHERE token=$1 AND expires>now()""", request.cookies.get("sid"))
        if not user and request.url.path not in ("/api/login","/api/signup"):
            return Response(status_code=401)
        request.state.user = user
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        return response


@app.post("/api/login")
async def login(form: Form, request: Request, response: Response):
    db = request.state.db
    row = await db.fetchrow("SELECT * FROM users WHERE email=$1", form.email.lower())
    require(row and hmac.compare_digest(row["password_hash"],
            digest(form.password, row["password_hash"].split(":")[0])), "credentials")
    sid = secrets.token_urlsafe(32)
    await db.execute("INSERT INTO sessions VALUES($1,$2,now()+interval '12 hours')", sid, row["id"])
    response.set_cookie("sid", sid, httponly=True, samesite="strict", max_age=43200)


@app.post("/api/logout")
async def logout(request: Request, response: Response):
    await request.state.db.execute("DELETE FROM sessions WHERE token=$1", request.cookies["sid"])
    response.delete_cookie("sid")


@app.post("/api/signup")
@app.post("/api/staff")
async def signup(form: Form, request: Request):
    staff = request.url.path == "/api/staff"
    if staff:
        require(request.state.user["role"] == "admin")
    require(form.name, "invalid", 422)
    result = await request.state.db.fetchval("""INSERT INTO users(name,email,password_hash,role)
        VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id""",
        form.name, form.email.lower(), digest(form.password), "mechanic" if staff else "customer")
    require(result, "duplicate", 409)


@app.get("/api/state")
async def state(request: Request):
    db, user = request.state.db, request.state.user
    # Keep the repair, its latest quote and its event log on the same snapshot.
    async with db.transaction(isolation="repeatable_read", readonly=True):
        return await load_state(db, user)


async def load_state(db, user):
    owner = user["id"] if user["role"] == "customer" else None
    rows = await db.fetch("""SELECT r.*,u.name FROM repairs r JOIN users u ON r.customer=u.id
        WHERE $1::int IS NULL OR r.customer=$1 ORDER BY r.updated DESC,r.id DESC""", owner)
    repairs = {r["id"]:dict(r, quotes=[], events=[]) for r in rows}
    ids = list(repairs)
    for q in await db.fetch("""SELECT *,expiry<=now() AND result='pending' AS expired FROM quotes
                              WHERE repair=ANY($1::int[]) ORDER BY id DESC""", ids):
        repairs[q["repair"]]["quotes"].append(dict(q))
    for e in await db.fetch("""SELECT e.*,u.name FROM events e JOIN users u ON e.actor=u.id
                               WHERE repair=ANY($1::int[]) ORDER BY e.id DESC""", ids):
        repairs[e["repair"]]["events"].append(dict(e))
    bookings = await db.fetch("""SELECT b.*,u.name FROM bookings b JOIN users u ON b.customer=u.id
        WHERE NOT EXISTS(SELECT 1 FROM repairs WHERE booking=b.id)
        AND ($1::int IS NULL OR b.customer=$1) ORDER BY slot""", owner)
    busy = await db.fetch("SELECT slot FROM bookings WHERE slot>=CURRENT_DATE-1")
    people = [] if owner else await db.fetch("""SELECT id,name,email,role FROM users
                  WHERE role='customer' OR $1 ORDER BY name""", user["role"]=="admin")
    observations = []
    if user["role"] == "admin":
        observations = await db.fetch("SELECT * FROM observations")
    return dict(user=dict(user), repairs=list(repairs.values()), people=list(map(dict, people)),
                bookings=list(map(dict, bookings)), busy=[r["slot"] for r in busy],
                observations=list(map(dict, observations)), now=datetime.now(LOCAL).replace(tzinfo=None))


async def valid_customer(db, uid):
    require(await db.fetchval("SELECT 1 FROM users WHERE role='customer' AND id=$1", uid))


@app.post("/api/book")
async def book(data: Vehicle, request: Request):
    user = request.state.user
    uid = user["id"] if user["role"] == "customer" else data.customer
    await valid_customer(request.state.db, uid)
    slot = data.slot
    require(slot and not slot.tzinfo and slot > datetime.now(LOCAL).replace(tzinfo=None)
            and 9 <= slot.hour <= 17 and not (slot.minute or slot.second or slot.microsecond), "slot", 409)
    row = await request.state.db.fetchval("""INSERT INTO bookings(customer,slot,vehicle,issue)
        VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id""", uid, slot, data.vehicle, data.issue)
    require(row, "slot", 409)


async def record(db, case, actor, stage):
    await db.execute("INSERT INTO events(repair,actor,stage) VALUES($1,$2,$3)", case, actor, stage)


@app.post("/api/cases")
async def create_case(request: Request, data: Vehicle):
    return await intake(request, None, data)


@app.post("/api/intake/{booking}")
async def check_in(request: Request, booking: int):
    return await intake(request, booking, None)


async def intake(request, booking, data):
    db, user = request.state.db, request.state.user
    require(user["role"] != "customer")
    async with db.transaction():
        if booking is not None:
            row = await db.fetchrow("SELECT * FROM bookings WHERE id=$1", booking)
            require(row)
            data = Vehicle.model_validate(dict(row))
        require(data, "invalid", 422)
        await valid_customer(db, data.customer)
        case = await db.fetchval("""INSERT INTO repairs(customer,vehicle,issue,booking)
            VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id""",
            data.customer, data.vehicle, data.issue, booking)
        require(case, "stale", 409)
        await record(db, case, user["id"], "received")
        return case


@app.post("/api/cases/{case}")
async def change(case: int, data: Action, request: Request):
    db, user = request.state.db, request.state.user
    action = data.action
    async with db.transaction():
        repair = await db.fetchrow("SELECT * FROM repairs WHERE id=$1 FOR UPDATE", case)
        require(repair)
        stage = repair["stage"]
        if action in ("approved","rejected"):
            require(user["role"]=="customer" and user["id"]==repair["customer"])
            decision = await db.fetchval("""UPDATE quotes SET result=$1,decided=clock_timestamp(),decided_by=$2
                WHERE id=$3 AND repair=$4 AND result='pending' AND expiry>clock_timestamp() RETURNING id""",
                action, user["id"], data.quote, case)
            require(decision and stage=="waiting", "stale", 409)
        else:
            require(user["role"]!="customer")
            if action == "call":
                require(stage!="closed","stale",409)
                await db.execute("UPDATE repairs SET calls=calls+1 WHERE id=$1", case)
                return
            if action == "quote":
                require(stage in ("diagnosing","waiting","rejected"),"stale",409)
                require(data.description and data.cost, "invalid", 422)
                if stage == "waiting":
                    replaced = await db.fetchval("""UPDATE quotes SET result='replaced'
                        WHERE repair=$1 AND result='pending' AND id=$2 RETURNING id""", case, data.quote)
                    require(replaced,"stale",409)
                await db.execute("INSERT INTO quotes(repair,description,cost) VALUES($1,$2,$3)",
                                 case, data.description, data.cost)
                action = "waiting"
            else:
                if action=="repair":
                    require(stage=="approved","blocked",409)
                transitions = {"received":"diagnosing","approved":"repair","repair":"ready","ready":"closed"}
                require(transitions.get(stage)==action,"stale",409)
        await db.execute("UPDATE repairs SET stage=$1,updated=clock_timestamp() WHERE id=$2", action, case)
        await record(db, case, user["id"], action)


@app.post("/api/observe/{uid}")
async def observe(uid: int, independent: bool, request: Request):
    require(request.state.user["role"]=="admin")
    db = request.state.db
    await valid_customer(db, uid)
    await db.execute("""INSERT INTO observations(customer,independent) VALUES($1,$2)
          ON CONFLICT(customer) DO UPDATE SET independent=$2, recorded=now()""", uid, independent)


@app.get("/api/quotes/{qid}.pdf")
async def pdf(qid: int, request: Request, lang: Literal["en","ru","kk"]="en"):
    user = request.state.user
    q = await request.state.db.fetchrow("""SELECT q.*,r.vehicle,r.customer,u.name,
            expiry<=now() AND result='pending' AS expired FROM quotes q JOIN repairs r ON q.repair=r.id
            JOIN users u ON u.id=r.customer WHERE q.id=$1""", qid)
    require(q and (user["role"]!="customer" or user["id"]==q["customer"]))
    return Response(render_pdf(q,lang),media_type="application/pdf",
                    headers={"Content-Disposition":f'attachment; filename="DrivePro-QT-{qid}.pdf"'})


app.mount("/", StaticFiles(directory="public", html=True))

