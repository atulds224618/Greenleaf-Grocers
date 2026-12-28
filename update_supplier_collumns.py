from app import app
from database import db
from sqlalchemy import inspect, text

with app.app_context():

    # Get existing supplier table columns
    columns = {
        column['name']
        for column in inspect(db.engine).get_columns('suppliers')
    }

    # Add category column if missing
    if 'category' not in columns:
        db.session.execute(
            text(
                "ALTER TABLE suppliers "
                "ADD COLUMN category VARCHAR(50) "
                "NOT NULL DEFAULT 'Other'"
            )
        )
        print("Category column added.")

    # Add status column if missing
    if 'status' not in columns:
        db.session.execute(
            text(
                "ALTER TABLE suppliers "
                "ADD COLUMN status VARCHAR(20) "
                "NOT NULL DEFAULT 'Active'"
            )
        )
        print("Status column added.")

    db.session.commit()

    print("Supplier database updated successfully!")