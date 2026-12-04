CREATE DATABASE IF NOT EXISTS government_assistant;
USE government_assistant;

CREATE TABLE IF NOT EXISTS schemes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255),
    category VARCHAR(120),
    level_name VARCHAR(80),
    description TEXT,
    eligibility TEXT,
    benefits TEXT,
    documents TEXT,
    application_url TEXT,
    source_url TEXT
);

CREATE TABLE IF NOT EXISTS documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    filename VARCHAR(255),
    content LONGTEXT
);
