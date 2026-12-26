CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE videos (
  id          SERIAL PRIMARY KEY,
  youtube_id  TEXT NOT NULL UNIQUE,
  title       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row per chunk. 384 = output size of all-MiniLM-L6-v2.
CREATE TABLE chunks (
  id          SERIAL PRIMARY KEY,
  video_id    INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  position    INTEGER NOT NULL,
  start_sec   REAL NOT NULL,
  end_sec     REAL NOT NULL,
  content     TEXT NOT NULL,
  embedding   VECTOR(384) NOT NULL,
  UNIQUE (video_id, position),
  CHECK (end_sec >= start_sec)
);

-- No vector index on purpose: a few hundred rows scan fast and the results
-- are exact. HNSW is worth it once there are many videos.
