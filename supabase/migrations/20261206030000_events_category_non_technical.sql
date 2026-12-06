-- Allow the "non-technical" event category.
ALTER TABLE events DROP CONSTRAINT IF EXISTS events_category_check;
ALTER TABLE events ADD CONSTRAINT events_category_check
  CHECK (category IN ('workshop', 'hackathon', 'ideathon', 'summit', 'talk', 'non-technical'));
