from dotenv import load_dotenv

# Load MySQL settings from backend/.env
load_dotenv()

from werkzeug.security import generate_password_hash
from database import init_db, create_admin, get_admin_by_username

init_db()

print("\n=== SchemeSaathi Admin Setup ===")

username = input("Enter admin username: ").strip()
password = input("Enter admin password: ")
confirm_password = input("Confirm admin password: ")

if not username or not password:
    print("Username and password cannot be empty.")

elif password != confirm_password:
    print("Passwords do not match.")

elif get_admin_by_username(username):
    print("This admin username already exists.")

else:
    password_hash = generate_password_hash(password)
    create_admin(username, password_hash)

    print("\nAdmin account created successfully!")