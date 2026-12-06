import os
import sqlite3
from pathlib import Path

BASE = Path(__file__).resolve().parent

DB_PATH = Path(
    os.getenv("DB_PATH", str(BASE / "assistant.db"))
)

DB_PATH.parent.mkdir(parents=True, exist_ok=True)

SEED = [
    ("National Scholarship Portal", "Education", "Central", "A portal through which students can discover and apply for eligible central and participating state scholarship schemes. Check the current scheme notice for exact conditions.", "Varies by scholarship, course, institution, income and category. Verify the specific scheme guidelines.", "Scholarship assistance as defined by the selected scheme.", "Typically identity, income, academic and bank-related documents as specified by the scheme.", "https://scholarships.gov.in/", "https://scholarships.gov.in/"),
    ("myScheme", "Multiple categories", "Central", "Government of India platform to discover schemes based on citizen profile and needs. It is a discovery resource rather than a single benefit scheme.", "Eligibility is different for each listed scheme. Open the relevant scheme's official guidelines.", "Depends on the selected scheme.", "Depends on the selected scheme.", "https://www.myscheme.gov.in/", "https://www.myscheme.gov.in/"),
    ("West Bengal Student Credit Card", "Education", "West Bengal", "West Bengal government education-loan support programme. Review the current official portal for terms, limits and application process.", "Check current official rules, eligible courses, institutions, applicant conditions and loan terms.", "Education loan support subject to current programme rules.", "Check the current official application checklist.", "https://wbscc.wb.gov.in/", "https://wbscc.wb.gov.in/"),
    ("PM-KISAN", "Agriculture", "Central", "Income support programme for eligible landholding farmer families, subject to exclusions and current government rules.", "Eligibility and exclusions must be checked using the latest official guidelines and land records.", "Financial assistance as specified by the current programme guidelines.", "Check official portal for current documents and e-KYC requirements.", "https://pmkisan.gov.in/", "https://pmkisan.gov.in/"),
    ("Pradhan Mantri Ujjwala Yojana", "Women and welfare", "Central", "Programme related to LPG connections for eligible adult women from poor households, subject to current rules.", "Check current eligibility, household conditions and exclusions on the official portal.", "LPG connection-related benefits as defined by current programme rules.", "Check the official application checklist and accepted proof documents.", "https://www.pmuy.gov.in/", "https://www.pmuy.gov.in/")
]

def _connect():
    if os.getenv("DB_TYPE", "sqlite").lower() == "mysql":
        import mysql.connector

        ca_path = BASE / "certs" / "tidb-ca.pem"

        return mysql.connector.connect(
            host=os.getenv("MYSQL_HOST"),
            port=int(os.getenv("MYSQL_PORT", "4000")),
            user=os.getenv("MYSQL_USER"),
            password=os.getenv("MYSQL_PASSWORD"),
            database=os.getenv("MYSQL_DATABASE"),
            ssl_ca=str(ca_path),
            ssl_verify_cert=True,
            ssl_verify_identity=True
        )

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def _is_mysql():
    return os.getenv("DB_TYPE", "sqlite").lower() == "mysql"

def init_db():
    conn = _connect()
    cur = conn.cursor()

    if _is_mysql():
        cur.execute("""CREATE TABLE IF NOT EXISTS schemes (
            id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255), category VARCHAR(120),
            level_name VARCHAR(80), description TEXT, eligibility TEXT, benefits TEXT,
            documents TEXT, application_url TEXT, source_url TEXT)""")

        cur.execute("""CREATE TABLE IF NOT EXISTS documents (
            id INT AUTO_INCREMENT PRIMARY KEY, filename VARCHAR(255), content LONGTEXT)""")

        cur.execute("""CREATE TABLE IF NOT EXISTS admin_users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(100) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL
        )""")

        cur.execute("SELECT COUNT(*) FROM schemes")

    else:
        cur.execute("""CREATE TABLE IF NOT EXISTS schemes (
            id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, category TEXT,
            level_name TEXT, description TEXT, eligibility TEXT, benefits TEXT,
            documents TEXT, application_url TEXT, source_url TEXT)""")

        cur.execute("""CREATE TABLE IF NOT EXISTS documents (
            id INTEGER PRIMARY KEY AUTOINCREMENT, filename TEXT, content TEXT)""")

        cur.execute("""CREATE TABLE IF NOT EXISTS admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL
        )""")

        cur.execute("SELECT COUNT(*) FROM schemes")

    count = cur.fetchone()[0]

    if count == 0:
        for row in SEED:
            if _is_mysql():
                cur.execute("""INSERT INTO schemes
                    (name,category,level_name,description,eligibility,benefits,documents,application_url,source_url)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)""", row)
            else:
                cur.execute("""INSERT INTO schemes
                    (name,category,level_name,description,eligibility,benefits,documents,application_url,source_url)
                    VALUES (?,?,?,?,?,?,?,?,?)""", row)

    conn.commit()
    cur.close()
    conn.close()

def list_schemes(query=""):
    import re

    conn = _connect()
    cur = conn.cursor(dictionary=True) if _is_mysql() else conn.cursor()

    query = str(query or "").strip().lower()

    if not query:
        cur.execute("SELECT * FROM schemes ORDER BY name")
    else:
        # Map common English and Bengali words to scheme categories.
        category_keywords = {
            "Education": [
                "student", "students", "education", "scholarship",
                "school", "college", "university", "শিক্ষার্থী",
                "ছাত্র", "ছাত্রী", "ছাত্রছাত্রী", "শিক্ষা",
                "বৃত্তি", "পড়াশোনা"
            ],
            "Agriculture": [
                "farmer", "farmers", "agriculture", "farming",
                "কৃষক", "কৃষকদের", "কৃষি", "চাষি", "চাষ"
            ],
            "Women and welfare": [
                "woman", "women", "female", "ujjwala",
                "মহিলা", "নারী", "মহিলাদের", "নারীদের"
            ]
        }

        matched_categories = []

        for category, keywords in category_keywords.items():
            if any(keyword in query for keyword in keywords):
                matched_categories.append(category)

        # Search using meaningful English words.
        stop_words = {
            "what", "which", "are", "is", "the", "for",
            "in", "of", "to", "and", "or", "can",
            "tell", "me", "about", "available", "government",
            "schemes", "scheme", "please", "show", "find",
            "list", "india", "related"
        }

        words = [
            word for word in re.findall(r"[a-zA-Z0-9]+", query)
            if len(word) >= 3 and word not in stop_words
        ]

        placeholder = "%s" if _is_mysql() else "?"

        conditions = []
        params = []

        for word in words:
            like = f"%{word}%"

            conditions.append(
                f"(name LIKE {placeholder} OR "
                f"category LIKE {placeholder} OR "
                f"description LIKE {placeholder} OR "
                f"level_name LIKE {placeholder} OR "
                f"eligibility LIKE {placeholder})"
            )

            params.extend([like] * 5)

        for category in matched_categories:
            conditions.append(f"category = {placeholder}")
            params.append(category)

        if conditions:
            sql = f"""
                SELECT * FROM schemes
                WHERE {" OR ".join(conditions)}
                ORDER BY name
            """
            cur.execute(sql, tuple(params))
        else:
            cur.execute("SELECT * FROM schemes ORDER BY name")

    rows = cur.fetchall()

    result = [
        dict(row) if not _is_mysql() else row
        for row in rows
    ]

    cur.close()
    conn.close()

    return result

def add_scheme(data):
    values = tuple(data.get(k, "") for k in ["name","category","level_name","description","eligibility","benefits","documents","application_url","source_url"])
    conn = _connect()
    cur = conn.cursor()
    placeholder = "%s" if _is_mysql() else "?"
    cur.execute(f"""INSERT INTO schemes
        (name,category,level_name,description,eligibility,benefits,documents,application_url,source_url)
        VALUES ({','.join([placeholder]*9)})""", values)
    conn.commit()
    cur.close()
    conn.close()

def update_scheme(scheme_id, data):
    fields = [
        "name",
        "category",
        "level_name",
        "description",
        "eligibility",
        "benefits",
        "documents",
        "application_url",
        "source_url"
    ]

    values = tuple(data.get(field, "") for field in fields)

    conn = _connect()
    cur = conn.cursor()

    placeholder = "%s" if _is_mysql() else "?"

    query = f"""
        UPDATE schemes
        SET name = {placeholder},
            category = {placeholder},
            level_name = {placeholder},
            description = {placeholder},
            eligibility = {placeholder},
            benefits = {placeholder},
            documents = {placeholder},
            application_url = {placeholder},
            source_url = {placeholder}
        WHERE id = {placeholder}
    """

    cur.execute(query, values + (scheme_id,))

    updated = cur.rowcount > 0

    conn.commit()
    cur.close()
    conn.close()

    return updated

def delete_scheme(scheme_id):
    conn = _connect()
    cur = conn.cursor()

    placeholder = "%s" if _is_mysql() else "?"

    cur.execute(
        f"DELETE FROM schemes WHERE id = {placeholder}",
        (scheme_id,)
    )

    deleted = cur.rowcount > 0

    conn.commit()
    cur.close()
    conn.close()

    return deleted

def save_document(filename, content):
    conn = _connect()
    cur = conn.cursor()
    placeholder = "%s" if _is_mysql() else "?"
    cur.execute(f"INSERT INTO documents (filename, content) VALUES ({placeholder},{placeholder})",
                (filename, content))
    conn.commit()
    cur.close()
    conn.close()

def search_documents(question, limit=5):
    # Lightweight local retrieval: rank document paragraphs by shared query terms.
    import re
    terms = set(re.findall(r"[a-zA-Z0-9]+", question.lower()))
    conn = _connect()
    cur = conn.cursor(dictionary=True) if _is_mysql() else conn.cursor()
    cur.execute("SELECT filename, content FROM documents")
    rows = cur.fetchall()
    cur.close()
    conn.close()
    ranked = []
    for row in rows:
        item = dict(row) if not _is_mysql() else row
        paragraphs = [p.strip() for p in item["content"].splitlines() if p.strip()]
        for paragraph in paragraphs:
            words = set(re.findall(r"[a-zA-Z0-9]+", paragraph.lower()))
            score = len(terms & words)
            if score:
                ranked.append({"filename": item["filename"], "content": paragraph, "score": score})
    ranked.sort(key=lambda x: x["score"], reverse=True)
    return ranked[:limit]

def list_documents():
    conn = _connect()
    cur = conn.cursor(dictionary=True) if _is_mysql() else conn.cursor()

    cur.execute("SELECT id, filename FROM documents ORDER BY id DESC")

    rows = cur.fetchall()
    result = [dict(row) if not _is_mysql() else row for row in rows]

    cur.close()
    conn.close()

    return result

def create_admin(username, password_hash):
    conn = _connect()

    if _is_mysql():
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO admin_users (username, password_hash) VALUES (%s, %s)",
            (username, password_hash)
        )
    else:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO admin_users (username, password_hash) VALUES (?, ?)",
            (username, password_hash)
        )

    conn.commit()
    cur.close()
    conn.close()

def update_admin_password(username, new_password_hash):
    conn = _connect()

    if _is_mysql():
        cur = conn.cursor()
        cur.execute(
            "UPDATE admin_users SET password_hash = %s WHERE username = %s",
            (new_password_hash, username)
        )
    else:
        cur = conn.cursor()
        cur.execute(
            "UPDATE admin_users SET password_hash = ? WHERE username = ?",
            (new_password_hash, username)
        )

    conn.commit()
    updated = cur.rowcount > 0

    cur.close()
    conn.close()

    return updated

def get_admin_by_username(username):
    conn = _connect()

    if _is_mysql():
        cur = conn.cursor(dictionary=True)
        cur.execute(
            "SELECT * FROM admin_users WHERE username = %s",
            (username,)
        )
    else:
        cur = conn.cursor()
        cur.execute(
            "SELECT * FROM admin_users WHERE username = ?",
            (username,)
        )

    row = cur.fetchone()

    if row is not None and not _is_mysql():
        row = dict(row)

    cur.close()
    conn.close()

    return row