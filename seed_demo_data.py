
import os
import shutil
import sqlite3
from datetime import datetime, timedelta, date
from decimal import Decimal, ROUND_HALF_UP

from werkzeug.security import generate_password_hash

from app import app
from database import db
import models


# =========================================================
# CONFIGURATION
# =========================================================

DB_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "greenleaf.db"
)

PASSWORD = "GreenLeaf@2027"
CONFIRMATION_TEXT = "RESET GREENLEAF DEMO DATA"

CENT = Decimal("0.01")


def money(value):
    return Decimal(str(value)).quantize(
        CENT,
        rounding=ROUND_HALF_UP
    )


# =========================================================
# DEMO STORE INFORMATION
# =========================================================

STORES = [
    {
        "store_name": "GreenLeaf Fresh Mart",
        "store_type": "Grocery Store",
        "store_phone": "9876501001",
        "store_address": "Mall Road, Shimla, Himachal Pradesh",
        "owner_name": "Aarav Mehta",
        "username": "aarav_demo",
        "email": "aarav.demo@example.com",
        "phone": "9876502001",
    },
    {
        "store_name": "Daily Needs Market",
        "store_type": "Grocery Store",
        "store_phone": "9876501002",
        "store_address": "Sector 17, Chandigarh",
        "owner_name": "Riya Kapoor",
        "username": "riya_demo",
        "email": "riya.demo@example.com",
        "phone": "9876502002",
    },
    {
        "store_name": "City Grocery Hub",
        "store_type": "Grocery Store",
        "store_phone": "9876501003",
        "store_address": "Sector 14, Gurgaon, Haryana",
        "owner_name": "Kabir Malhotra",
        "username": "kabir_demo",
        "email": "kabir.demo@example.com",
        "phone": "9876502003",
    },
]


# =========================================================
# SUPPLIER INFORMATION
# =========================================================

SUPPLIER_TEMPLATES = [
    ("Fresh Dairy Distributors", "Amit Verma", "Dairy"),
    ("Himalayan Farm Supply", "Rohit Thakur", "Vegetables"),
    ("Sunrise Food Wholesale", "Neha Sharma", "Fruits"),
    ("Prime Grocery Suppliers", "Vikram Singh", "Grains"),
]


# =========================================================
# PRODUCT INFORMATION
# Product categories and units follow app.py validation.
# =========================================================

PRODUCT_TEMPLATES = [
    # DAIRY
    ("Amul Milk", "Dairy", "Amul", 48, 55, 60, 5, "litre"),
    ("Mother Dairy Curd", "Dairy", "Mother Dairy", 65, 75, 80, 5, "kg"),
    ("Amul Butter", "Dairy", "Amul", 48, 58, 60, 5, "piece"),
    ("Paneer Fresh", "Dairy", "Local Dairy", 260, 300, 320, 5, "kg"),
    ("Cheese Slices", "Dairy", "Amul", 110, 135, 145, 5, "piece"),

    # BAKERY
    ("Brown Bread", "Bakery", "Modern", 35, 45, 50, 5, "piece"),
    ("White Bread", "Bakery", "Britannia", 30, 40, 45, 5, "piece"),
    ("Butter Croissant", "Bakery", "Local Bakery", 35, 50, 55, 5, "piece"),
    ("Rusk Toast", "Bakery", "Britannia", 65, 80, 85, 5, "piece"),
    ("Chocolate Cake", "Bakery", "Local Bakery", 180, 220, 240, 5, "piece"),

    # GROCERY
    ("Basmati Rice", "Grocery", "India Gate", 85, 110, 120, 5, "kg"),
    ("Wheat Flour", "Grocery", "Aashirvaad", 38, 48, 52, 5, "kg"),
    ("Sugar", "Grocery", "Madhur", 40, 48, 50, 5, "kg"),
    ("Sunflower Oil", "Grocery", "Fortune", 125, 145, 155, 5, "litre"),
    ("Toor Dal", "Grocery", "Local Brand", 105, 130, 140, 5, "kg"),
]


# =========================================================
# HELPERS
# =========================================================

def get_schema_snapshot(connection):
    rows = connection.execute(
        """
        SELECT type, name, sql
        FROM sqlite_master
        WHERE type IN ('table', 'index')
          AND name NOT LIKE 'sqlite_%'
        ORDER BY type, name
        """
    ).fetchall()

    return tuple(
        (row[0], row[1], row[2])
        for row in rows
    )


def create_backup():
    if not os.path.exists(DB_PATH):
        raise FileNotFoundError(
            f"Database not found: {DB_PATH}"
        )

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

    backup_path = os.path.join(
        os.path.dirname(DB_PATH),
        f"greenleaf_before_demo_reset_{timestamp}.db"
    )

    shutil.copy2(DB_PATH, backup_path)

    return backup_path


def create_suppliers(store_id, store_number):
    suppliers = []

    for index, (name, contact, category) in enumerate(
        SUPPLIER_TEMPLATES,
        start=1
    ):
        supplier = models.Supplier(
            supplier_name=f"{name} {store_number}",
            contact_person=contact,
            phone=f"981100{store_number}{index:02d}",
            email=f"supplier{store_number}{index}@example.com",
            address=f"Wholesale Market, Store {store_number}",
            store_id=store_id,
            category=category,
            status="Active",
            created_at=datetime.now() - timedelta(days=60)
        )

        db.session.add(supplier)
        suppliers.append(supplier)

    db.session.flush()

    return suppliers


def create_products(store_id, suppliers, store_number):
    products = []

    for index, template in enumerate(
        PRODUCT_TEMPLATES,
        start=1
    ):
        (
            name,
            category,
            brand,
            purchase_price,
            selling_price,
            mrp,
            gst,
            unit
        ) = template

        supplier = suppliers[(index - 1) % len(suppliers)]

        # Different stock conditions for dashboard demonstrations.
        if index in (3, 8):
            stock = 4
        elif index in (5, 11):
            stock = 9
        elif index == 15:
            stock = 2
        else:
            stock = 35 + (index * 3)

        min_stock = 10
        reorder_quantity = 25

        product = models.Product(
            product_name=name,
            sku=f"GL{store_number}-{index:03d}",
            brand=brand,
            barcode=f"890100{store_number}{index:04d}",
            category=category,
            purchase_price=money(purchase_price),
            selling_price=money(selling_price),
            mrp=money(mrp),
            gst=Decimal(str(gst)),
            stock_quantity=stock,
            unit=unit,
            min_stock_level=min_stock,
            reorder_quantity=reorder_quantity,
            expiry_date=(
                date.today() + timedelta(days=20 + index)
                if index in (1, 2, 6, 7)
                else None
            ),
            status="active",
            store_id=store_id,
            supplier_id=supplier.id,
            created_at=datetime.now() - timedelta(days=45),
            updated_at=datetime.now()
        )

        db.session.add(product)
        products.append(product)

    db.session.flush()

    return products


# =========================================================
# SALES GENERATION
# =========================================================

def create_sales(store_id, products, store_number):
    payment_methods = ["Cash", "UPI", "Card"]

    customers = [
        ("Rahul Sharma", "9811111001"),
        ("Priya Verma", "9811111002"),
        ("Aman Gupta", "9811111003"),
        ("Neha Kapoor", "9811111004"),
        ("Walk-in Customer", None),
        ("Vikas Mehta", "9811111005"),
        ("Simran Kaur", "9811111006"),
        ("Rohan Thakur", "9811111007"),
    ]

    now = datetime.now()

    # 8 sales per store, spread over the last 30 days.
    sale_offsets = [1, 3, 5, 8, 12, 17, 23, 28]

    for sale_number, day_offset in enumerate(
        sale_offsets,
        start=1
    ):
        sale_date = now - timedelta(
            days=day_offset,
            hours=sale_number
        )

        customer_name, customer_phone = customers[
            sale_number - 1
        ]

        # Pick 3 different products for each sale.
        start_index = (
            (sale_number - 1) * 2 + store_number
        ) % len(products)

        selected_products = [
            products[start_index % len(products)],
            products[(start_index + 4) % len(products)],
            products[(start_index + 9) % len(products)]
        ]

        quantities = [
            1 + (sale_number % 3),
            1 + ((sale_number + 1) % 2),
            1 + (sale_number % 2)
        ]

        item_data = []
        subtotal = Decimal("0.00")

        for product, quantity in zip(
            selected_products,
            quantities
        ):
            # Keep stock non-negative.
            quantity = min(
                quantity,
                max(1, product.stock_quantity)
            )

            unit_price = money(product.selling_price)
            item_subtotal = money(unit_price * quantity)

            subtotal += item_subtotal

            item_data.append({
                "product": product,
                "quantity": quantity,
                "unit_price": unit_price,
                "item_subtotal": item_subtotal,
                "gst_rate": Decimal(str(product.gst)),
            })

        subtotal = money(subtotal)

        # Small realistic discounts.
        discount = money(
            subtotal * Decimal("0.02")
        ) if sale_number % 3 == 0 else Decimal("0.00")

        total_gst = Decimal("0.00")
        sale_items = []

        for item in item_data:
            item_subtotal = item["item_subtotal"]

            if subtotal > 0:
                item_discount = (
                    discount * item_subtotal / subtotal
                )
            else:
                item_discount = Decimal("0.00")

            taxable_amount = money(
                item_subtotal - item_discount
            )

            gst_amount = money(
                taxable_amount *
                item["gst_rate"] /
                Decimal("100")
            )

            line_total = money(
                taxable_amount + gst_amount
            )

            total_gst += gst_amount

            sale_items.append({
                **item,
                "gst_amount": gst_amount,
                "line_total": line_total
            })

        total_gst = money(total_gst)

        grand_total = money(
            subtotal - discount + total_gst
        )

        invoice_number = (
            f"DEMO{store_number}-"
            f"{sale_date.strftime('%Y%m%d')}-"
            f"{sale_number:03d}"
        )

        sale = models.Sale(
            invoice_number=invoice_number,
            customer_name=customer_name,
            customer_phone=customer_phone,
            subtotal=subtotal,
            discount=discount,
            gst_amount=total_gst,
            grand_total=grand_total,
            payment_method=payment_methods[
                (sale_number - 1) % len(payment_methods)
            ],
            payment_status="Paid",
            store_id=store_id,
            sale_date=sale_date
        )

        db.session.add(sale)
        db.session.flush()

        for item in sale_items:
            product = item["product"]

            sale_item = models.SaleItem(
                sale_id=sale.id,
                product_id=product.id,
                product_name=product.product_name,
                sku=product.sku,
                quantity=item["quantity"],
                unit_price=item["unit_price"],
                gst_rate=item["gst_rate"],
                gst_amount=item["gst_amount"],
                line_total=item["line_total"],
                purchase_price_at_sale=money(
                    product.purchase_price
                )
            )

            db.session.add(sale_item)

            product.stock_quantity = max(
                0,
                product.stock_quantity - item["quantity"]
            )

            product.updated_at = datetime.now()


# =========================================================
# RESET AND SEED
# =========================================================

def main():
    print("\n=========================================")
    print(" GREENLEAF DEMO DATABASE RESET")
    print("=========================================")

    print(f"\nDatabase: {DB_PATH}")

    if not os.path.exists(DB_PATH):
        print("\nERROR: Database file does not exist.")
        return

    print("\nExisting database backup will be created first.")

    confirmation = input(
        f"\nType '{CONFIRMATION_TEXT}' to continue: "
    ).strip()

    if confirmation != CONFIRMATION_TEXT:
        print("\nConfirmation did not match.")
        print("No database records were changed.")
        return

    backup_path = create_backup()

    print(f"\nBackup created: {backup_path}")

    try:
        with app.app_context():

            # Capture the original schema definitions.
            with sqlite3.connect(DB_PATH) as connection:
                original_schema = get_schema_snapshot(
                    connection
                )

            print("\nStarting database transaction...")

            with db.session.begin():

                # Delete dependent records first.
                models.SaleItem.query.delete(
                    synchronize_session=False
                )

                models.Sale.query.delete(
                    synchronize_session=False
                )

                models.Product.query.delete(
                    synchronize_session=False
                )

                models.Supplier.query.delete(
                    synchronize_session=False
                )

                models.Store.query.delete(
                    synchronize_session=False
                )

                models.User.query.delete(
                    synchronize_session=False
                )

                # Create the three demo accounts and stores.
                for store_number, store_data in enumerate(
                    STORES,
                    start=1
                ):
                    user = models.User(
                        full_name=store_data["owner_name"],
                        username=store_data["username"],
                        email=store_data["email"],
                        phone=store_data["phone"],
                        password_hash=generate_password_hash(
                            PASSWORD
                        ),
                        created_at=datetime.now()
                    )

                    db.session.add(user)
                    db.session.flush()

                    store = models.Store(
                        store_name=store_data["store_name"],
                        store_type=store_data["store_type"],
                        store_phone=store_data["store_phone"],
                        store_address=store_data["store_address"],
                        owner_id=user.id
                    )

                    db.session.add(store)
                    db.session.flush()

                    suppliers = create_suppliers(
                        store.id,
                        store_number
                    )

                    products = create_products(
                        store.id,
                        suppliers,
                        store_number
                    )

                    create_sales(
                        store.id,
                        products,
                        store_number
                    )

                # Ensure all inserts have been issued.
                db.session.flush()

                # Verify that table definitions have not changed.
                connection = db.session.connection()

                new_schema = get_schema_snapshot(
                    connection.connection
                )

                if original_schema != new_schema:
                    raise RuntimeError(
                        "Database schema changed unexpectedly. "
                        "Rolling back."
                    )

            print("\n=========================================")
            print(" DEMO DATA CREATED SUCCESSFULLY")
            print("=========================================")

            print("\nFinal record counts:")

            print("Users:", models.User.query.count())
            print("Stores:", models.Store.query.count())
            print("Suppliers:", models.Supplier.query.count())
            print("Products:", models.Product.query.count())
            print("Sales:", models.Sale.query.count())
            print("Sale Items:", models.SaleItem.query.count())

            print("\nDemo login credentials:")
            print("-----------------------------------------")

            for store_data in STORES:
                print(
                    f"\nStore: {store_data['store_name']}"
                )
                print(
                    f"Username: {store_data['username']}"
                )
                print(f"Password: {PASSWORD}")

            print("\nOriginal database backup:")
            print(backup_path)

            print("\nExisting database schema preserved.")
            print("No application source files were modified.")

    except Exception as error:
        db.session.rollback()

        print("\n=========================================")
        print(" RESET FAILED")
        print("=========================================")

        print("\nError:", str(error))
        print("\nThe database transaction was rolled back.")
        print("Your backup remains available at:")
        print(backup_path)

        raise

    finally:
        db.session.remove()


if __name__ == "__main__":
    main()
