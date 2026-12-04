-- Allow the "ideathon" category and mark Regen as an ideathon.
ALTER TABLE events DROP CONSTRAINT IF EXISTS events_category_check;
ALTER TABLE events ADD CONSTRAINT events_category_check
  CHECK (category IN ('workshop', 'hackathon', 'ideathon', 'summit', 'talk'));

UPDATE events SET category = 'ideathon' WHERE id IN ('iw-regen', 'iw-root-to-revenue');
