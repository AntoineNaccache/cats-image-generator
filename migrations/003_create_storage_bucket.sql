-- Run this in your Supabase SQL editor
-- Creates the storage bucket for generated cat images

INSERT INTO storage.buckets (id, name, public)
VALUES ('cat-images', 'cat-images', true)
ON CONFLICT (id) DO NOTHING;
