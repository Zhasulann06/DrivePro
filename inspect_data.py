import asyncio
import os
import asyncpg
import start


async def show():
    start.database()
    db = await asyncpg.connect(os.environ["DATABASE_URL"])
    try:
        for query in [
            "SELECT id,vehicle,stage,updated FROM repairs ORDER BY id DESC LIMIT 10",
            "SELECT id,repair,cost,result,decided_by,decided FROM quotes ORDER BY id DESC LIMIT 10",
            "SELECT repair,actor,stage,at FROM events ORDER BY id DESC LIMIT 12",
        ]:
            print("\n",query)
            for record in await db.fetch(query):
                print("  |  ".join(str(v) for v in record.values()))
    finally:
        await db.close()


if __name__ == "__main__":
    asyncio.run(show())
