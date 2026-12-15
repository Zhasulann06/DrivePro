"""Populate a new or partially populated DrivePro demo once."""
import asyncio
import os
from datetime import datetime, timedelta
import asyncpg
import start
from app import LOCAL, digest

CARS = ['Kia Rio','Toyota Camry','Mazda CX-5','Honda Civic','Skoda Octavia',
        'Hyundai Sonata','Toyota RAV4','Ford Focus','Kia K5','Lexus ES',
        'Hyundai Tucson','Renault Duster','Nissan X-Trail','BMW X3','Audi A4',
        'Chevrolet Cobalt','Kia Seltos','Toyota Prius','Honda Accord','Mazda 6']
WORK = [('Brake noise','Replace front brake pads',48000),
        ('Oil service due','Change oil and filter',32000),
        ('Weak battery','Replace battery and test charging',58000),
        ('Cabin airflow low','Replace cabin filter',12500),
        ('Steering vibration','Balance wheels',18000)]


async def seed(db):
    async with db.transaction():
        await db.execute('SELECT pg_advisory_xact_lock(407434)')
        if await db.fetchval("SELECT EXISTS(SELECT FROM users WHERE email LIKE 'pilot-%@drive.test')"):
            return
        for role,total in [('customer',15),('mechanic',4)]:
            count=await db.fetchval('SELECT count(*) FROM users WHERE role=$1',role)
            for num in range(count+1,total+1):
                await db.execute('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)',
                    f'Demo {role} {num:02}',f'pilot-{role}-{num}@drive.test',digest(os.urandom(24).hex()),role)
        async def users(role):
            return [row['id'] for row in await db.fetch('SELECT id FROM users WHERE role=$1 ORDER BY id',role)]
        clients=await users('customer')
        staff=await users('mechanic')
        now=datetime.now(LOCAL)
        missing=30-await db.fetchval('SELECT count(*) FROM repairs')
        closed=max(0,15-await db.fetchval("SELECT count(*) FROM repairs WHERE stage='closed'"))
        fleet=max(1,20-await db.fetchval('SELECT count(DISTINCT vehicle) FROM repairs'))
        extras=35-await db.fetchval('SELECT count(*) FROM quotes')-missing
        for i in range(missing):
            car=i%fleet
            uid=clients[car%len(clients)]
            worker=staff[i%len(staff)]
            issue,work,cost=WORK[i%len(WORK)]
            vehicle=f'{CARS[car]} · DEMO {car+1:02}'
            stage='closed' if i<closed else ['ready','repair','waiting','approved','rejected'][i%5]
            created=now-timedelta(days=25-i if i<closed else 2,hours=missing-i)
            case=await db.fetchval("""INSERT INTO repairs(customer,vehicle,issue,created,stage,calls)
                 VALUES($1,$2,$3,$4,$5,$6) RETURNING id""",uid,vehicle,issue,created,stage,[0,1,0,2,0][i%5])
            events=[('received',worker,created),('diagnosing',worker,created+timedelta(minutes=10))]
            for revision in range(2 if i<extras else 1):
                first=i<extras and revision==0
                issued=events[-1][2]+timedelta(minutes=18)
                events.append(('waiting',worker,issued))
                result='rejected' if first or stage=='rejected' else 'pending' if stage=='waiting' else 'approved'
                decided=None if result=='pending' else issued+timedelta(minutes=8+i*7%46)
                await db.execute("""INSERT INTO quotes(repair,description,cost,issued,expiry,result,decided,decided_by)
                    VALUES($1,$2,$3,$4,$5,$6,$7,$8)""",case,work+(' + inspection' if first else ''),
                    cost+(9000 if first else 0),issued,issued+timedelta(days=7),result,decided,uid if decided else None)
                if decided:
                    events.append((result,uid,decided))
            if stage in ('repair','ready','closed'):
                for name,minutes in [('repair',12),('ready',85),('closed',45)]:
                    events.append((name,worker,events[-1][2]+timedelta(minutes=minutes)))
                    if name==stage:
                        break
            await db.executemany('INSERT INTO events(repair,stage,actor,at) VALUES($1,$2,$3,$4)',
                                 [(case,*event) for event in events])
            await db.execute('UPDATE repairs SET updated=$1 WHERE id=$2',events[-1][2],case)
        for i,uid in enumerate(clients[:10]):
            await db.execute('INSERT INTO observations(customer,independent) VALUES($1,$2) ON CONFLICT DO NOTHING',uid,i not in (4,8))
        visits=await db.fetchval('SELECT count(*) FROM bookings b WHERE NOT EXISTS(SELECT FROM repairs WHERE booking=b.id)')
        for i in range(60):
            if visits>=10:
                break
            slot=now.replace(tzinfo=None,hour=9+i%5,minute=0,second=0,microsecond=0)+timedelta(days=1+i//5)
            car=i%fleet
            added=await db.fetchval("""INSERT INTO bookings(customer,vehicle,issue,slot)
               VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id""",clients[car%len(clients)],
               f'{CARS[car]} · DEMO {car+1:02}',WORK[i%5][0],slot)
            visits+=bool(added)


async def main():
    start.database()
    db=await asyncpg.connect(os.environ['DATABASE_URL'])
    try:
        await seed(db)
        print(await db.fetchrow("""SELECT count(*) AS orders,count(distinct vehicle) AS vehicles,
            count(*) filter(where stage='closed') AS closed,(select count(*) from quotes) AS quotes,
            (select count(*) from users where role='customer') AS customers,
            (select count(*) from users where role='mechanic') AS mechanics,
            (select count(*) from bookings b where not exists(select from repairs where booking=b.id)) AS visits
            FROM repairs"""))
    finally:
        await db.close()


if __name__=='__main__':
    asyncio.run(main())
