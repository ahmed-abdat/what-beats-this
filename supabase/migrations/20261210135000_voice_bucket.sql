-- Cached Judge voice lines (written only by the voice Edge Function with the service role).
insert into storage.buckets (id, name, public, allowed_mime_types, file_size_limit)
values ('voice', 'voice', true, array['audio/mpeg'], 1048576)
on conflict (id) do nothing;
