-- SPDX-License-Identifier: AGPL-3.0-only
-- The walking skeleton's only table (KAN-55): a comment pinned to an element on a page.
CREATE TABLE pins (
    id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    page_url   text        NOT NULL CHECK (char_length(page_url) BETWEEN 1 AND 2048),
    selector   text        NOT NULL CHECK (char_length(selector) BETWEEN 1 AND 1024),
    comment    text        NOT NULL CHECK (char_length(comment) BETWEEN 1 AND 5000),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX pins_page_url_created_at ON pins (page_url, created_at);
