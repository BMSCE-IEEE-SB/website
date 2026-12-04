-- Repairs event descriptions that were saved with garbled characters (e.g. "â‚¹" for the rupee sign,
-- "â€™" for an apostrophe). The garbled sequences are built with chr() so this file is safe to paste anywhere.
update public.events
set description = replace(replace(replace(replace(description,
      chr(226) || chr(8218) || chr(185), chr(8377)),   -- rupee sign
      chr(226) || chr(8364) || chr(8482), chr(8217)),  -- right single quote / apostrophe
      chr(226) || chr(8364) || chr(8211), chr(8211)),  -- en dash
      chr(226) || chr(8364) || chr(8212), chr(8212))   -- em dash
where description like '%' || chr(226) || '%';
