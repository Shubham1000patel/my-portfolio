-- ═══════════════════════════════════════════════════════════════════
-- Migration: 0001_initial_schema.sql
-- Description: Create the initial database schema for the portfolio
-- 
-- This creates the contacts table to store messages from the 
-- contact form submissions.
-- ═══════════════════════════════════════════════════════════════════

-- Create contacts table
-- This stores all contact form submissions from website visitors
CREATE TABLE IF NOT EXISTS contacts (
  id         INTEGER  PRIMARY KEY AUTOINCREMENT,  -- Unique message ID
  name       TEXT     NOT NULL,                   -- Sender's full name
  email      TEXT     NOT NULL,                   -- Sender's email address
  subject    TEXT     NOT NULL,                   -- Message subject
  message    TEXT     NOT NULL,                   -- Full message content
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP   -- Timestamp (auto-set)
);

-- Index on email for faster lookups if you want to filter by sender
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email);

-- Index on created_at for faster ordering by date
CREATE INDEX IF NOT EXISTS idx_contacts_created_at ON contacts(created_at DESC);
