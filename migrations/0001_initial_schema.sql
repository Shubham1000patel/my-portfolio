-- ═══════════════════════════════════════════════════════════
--  DATABASE SCHEMA  –  Shubham Patel Portfolio
--  Migration: 0001_initial_schema.sql
--  Creates: contacts, projects, blog_posts tables
-- ═══════════════════════════════════════════════════════════

-- ─── Contact Form Submissions ────────────────────────────
CREATE TABLE IF NOT EXISTS contacts (
  id         INTEGER  PRIMARY KEY AUTOINCREMENT,
  name       TEXT     NOT NULL,
  email      TEXT     NOT NULL,
  subject    TEXT     NOT NULL,
  message    TEXT     NOT NULL,
  is_read    INTEGER  NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ─── Portfolio Projects ──────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id          INTEGER  PRIMARY KEY AUTOINCREMENT,
  title       TEXT     NOT NULL,
  description TEXT     NOT NULL,
  tech_stack  TEXT     NOT NULL,   -- JSON array  e.g. '["Python","Flask"]'
  github_url  TEXT,
  live_url    TEXT,
  image_url   TEXT,
  category    TEXT     NOT NULL DEFAULT 'personal',  -- personal | professional | college
  featured    INTEGER  NOT NULL DEFAULT 0,
  sort_order  INTEGER  NOT NULL DEFAULT 0,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ─── Blog Posts ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS blog_posts (
  id           INTEGER  PRIMARY KEY AUTOINCREMENT,
  title        TEXT     NOT NULL,
  slug         TEXT     NOT NULL UNIQUE,
  excerpt      TEXT     NOT NULL,
  content      TEXT     NOT NULL,
  tags         TEXT     NOT NULL DEFAULT '[]',  -- JSON array  e.g. '["Python","Tutorial"]'
  cover_image  TEXT,
  published    INTEGER  NOT NULL DEFAULT 0,
  views        INTEGER  NOT NULL DEFAULT 0,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ─── Indexes for fast lookup ─────────────────────────────
CREATE INDEX IF NOT EXISTS idx_contacts_created   ON contacts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_featured  ON projects(featured DESC, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_blog_slug          ON blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_blog_published     ON blog_posts(published DESC, created_at DESC);

-- ─── Seed: Default Projects ──────────────────────────────
INSERT OR IGNORE INTO projects (id, title, description, tech_stack, github_url, category, featured, sort_order) VALUES
(1,
 'Personal Finance Manager',
 'A full-stack personal finance web application built with Python/Flask and SQLite. Features complete CRUD operations for financial transactions, automated database backup/restore, data export, form validation, and exception handling.',
 '["Python","Flask","SQLite","HTML","Bootstrap","REST API"]',
 'https://github.com/Shubham1000patel',
 'personal', 1, 1),
(2,
 'Influencer Hub',
 'A responsive web platform for influencer profiles and campaign management. Integrated WordPress CMS for easy content management and user interaction features. Designed for seamless user experience across all devices.',
 '["HTML","CSS","WordPress","JavaScript"]',
 'https://github.com/Shubham1000patel',
 'college', 0, 2),
(3,
 'Internal Web Applications (×3)',
 'Engineered and maintained three internal web applications at Siddhaye Consultancy Services handling 10,000+ daily transactions. Implemented RESTful APIs, maintained 99.9% uptime, and improved team efficiency by 20%.',
 '["Python","Flask","MySQL","SQLite","REST API","Git"]',
 NULL,
 'professional', 1, 3);

-- ─── Seed: Default Blog Posts ────────────────────────────
INSERT OR IGNORE INTO blog_posts (id, title, slug, excerpt, content, tags, published) VALUES
(1,
 'Building REST APIs with Python Flask – A Complete Guide',
 'building-rest-apis-python-flask',
 'Learn how to build production-ready REST APIs using Python Flask. We cover routing, validation, error handling, and database integration step-by-step.',
 '# Building REST APIs with Python Flask

REST APIs are the backbone of modern web applications. In this guide, I will walk you through building a production-ready REST API using Python Flask based on my real-world experience.

## What is a REST API?

A REST API (Representational State Transfer) is an architectural style for building web services. It uses standard HTTP methods like GET, POST, PUT, and DELETE to perform operations on resources.

## Setting Up Flask

```python
from flask import Flask, jsonify, request
from flask_sqlalchemy import SQLAlchemy

app = Flask(__name__)
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///portfolio.db"
db = SQLAlchemy(app)
```

## Creating Your First Endpoint

```python
@app.route("/api/projects", methods=["GET"])
def get_projects():
    projects = Project.query.all()
    return jsonify([p.to_dict() for p in projects])
```

## Error Handling Best Practices

Always return consistent error responses:

```python
@app.errorhandler(404)
def not_found(e):
    return jsonify({"error": "Resource not found", "code": 404}), 404
```

## Conclusion

Building REST APIs with Flask is straightforward once you understand the fundamentals. Keep your endpoints clean, validate inputs, and always handle errors gracefully.',
 '["Python","Flask","REST API","Backend","Tutorial"]',
 1),
(2,
 'Python OOP: Classes and Objects Explained Simply',
 'python-oop-classes-objects-explained',
 'Object-Oriented Programming can feel overwhelming at first. In this post, I break down Python classes, objects, inheritance, and encapsulation using real-world analogies.',
 '# Python OOP: Classes and Objects Explained Simply

Object-Oriented Programming (OOP) is one of the most important concepts in software development. Let me break it down with simple examples.

## What is a Class?

A class is like a blueprint. Think of it as a cookie cutter — the class defines the shape, and objects are the actual cookies.

```python
class Developer:
    def __init__(self, name, skills):
        self.name = name
        self.skills = skills
    
    def introduce(self):
        return f"Hi, I am {self.name} and I know {self.skills}"

shubham = Developer("Shubham", ["Python", "Flask"])
print(shubham.introduce())
```

## The Four Pillars of OOP

1. **Encapsulation** – Bundling data and methods together
2. **Inheritance** – Child classes inherit from parent classes  
3. **Polymorphism** – Same method, different behaviors
4. **Abstraction** – Hiding complexity, showing only essentials

## Conclusion

OOP makes your code more organized, reusable, and easier to maintain. Start with small classes and build up from there.',
 '["Python","OOP","Programming","Tutorial","Beginners"]',
 1),
(3,
 'SQLite vs MySQL: Which Should You Choose for Your Project?',
 'sqlite-vs-mysql-comparison',
 'Both SQLite and MySQL are popular relational databases, but they serve different purposes. Here is a practical comparison to help you make the right choice for your next project.',
 '# SQLite vs MySQL: Which Should You Choose?

Choosing the right database is a critical decision. Let me share my experience working with both.

## SQLite

SQLite is a serverless, file-based database. Perfect for:
- Small to medium applications
- Development and prototyping
- Embedded systems
- Single-user applications

```python
import sqlite3
conn = sqlite3.connect("myapp.db")
cursor = conn.cursor()
cursor.execute("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT)")
```

## MySQL

MySQL is a full-featured, server-based database. Best for:
- Large-scale applications
- Multi-user environments
- High-traffic websites
- Complex queries and joins

## My Recommendation

- **Use SQLite** for personal projects, scripts, and prototypes
- **Use MySQL** for production web applications with multiple users

Both are excellent choices — pick based on your scale and requirements.',
 '["Database","SQLite","MySQL","Backend","Python"]',
 1);
