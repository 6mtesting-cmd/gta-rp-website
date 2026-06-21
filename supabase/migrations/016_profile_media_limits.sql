-- Raise profile media limits for higher-quality photos and GIFs.
UPDATE storage.buckets
SET file_size_limit = 15728640
WHERE id = 'profile-banners';

UPDATE storage.buckets
SET file_size_limit = 10485760
WHERE id = 'profile-avatars';
