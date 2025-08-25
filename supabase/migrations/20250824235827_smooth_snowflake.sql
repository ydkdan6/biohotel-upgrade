/*
  # Kaduna Polytechnic Hostel Booking System Database Schema

  1. New Tables
    - `users` - Student profiles with authentication data
      - `id` (uuid, primary key)
      - `full_name` (text)
      - `email` (text, unique)
      - `level` (enum: 100, 200, 300, 400)
      - `department` (enum: Computer Science, SLT, Civil Engineering, Mass Comm, Printing, Agric Tech)
      - `fingerprint_enrolled` (boolean)
      - `created_at` (timestamp)

    - `campuses` - Different campus locations
      - `id` (uuid, primary key)
      - `name` (text)
      - `created_at` (timestamp)

    - `rooms` - Available rooms in each campus
      - `id` (uuid, primary key)
      - `campus_id` (uuid, foreign key)
      - `title` (text)
      - `amenities` (text array)
      - `available` (boolean)
      - `created_at` (timestamp)

    - `bookings` - Student room reservations
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key)
      - `room_id` (uuid, foreign key)
      - `room_number` (integer)
      - `floor` (enum: first, second, third, last)
      - `student_picture` (text)
      - `fees_receipt` (text)
      - `payment_status` (enum: pending, completed, failed)
      - `payment_reference` (text)
      - `admin_approval` (enum: pending, approved, rejected)
      - `amount` (numeric)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Add admin policies for booking management

  3. Initial Data
    - Insert campus data
    - Insert room data for each campus
*/

-- Create custom types
CREATE TYPE user_level AS ENUM ('100', '200', '300', '400');
CREATE TYPE user_department AS ENUM ('Computer Science', 'SLT', 'Civil Engineering', 'Mass Comm', 'Printing', 'Agric Tech');
CREATE TYPE floor_type AS ENUM ('first', 'second', 'third', 'last');
CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed');
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected');

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text UNIQUE NOT NULL,
  level user_level NOT NULL,
  department user_department NOT NULL,
  fingerprint_enrolled boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Campuses table
CREATE TABLE IF NOT EXISTS campuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Rooms table
CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id uuid REFERENCES campuses(id) ON DELETE CASCADE,
  title text NOT NULL,
  amenities text[] DEFAULT ARRAY['Study Table', 'Wardrobe', 'Bed'],
  available boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  room_id uuid REFERENCES rooms(id) ON DELETE CASCADE,
  room_number integer NOT NULL CHECK (room_number >= 1 AND room_number <= 12),
  floor floor_type NOT NULL,
  student_picture text,
  fees_receipt text,
  payment_status payment_status DEFAULT 'pending',
  payment_reference text,
  admin_approval approval_status DEFAULT 'pending',
  amount numeric DEFAULT 50000,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE campuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can read own profile"
  ON users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admin can read all users"
  ON users
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND email = 'admin@kadunapolytechnic.edu.ng'
    )
  );

-- Campuses policies (read-only for all authenticated users)
CREATE POLICY "Authenticated users can read campuses"
  ON campuses
  FOR SELECT
  TO authenticated
  USING (true);

-- Rooms policies (read-only for all authenticated users)
CREATE POLICY "Authenticated users can read rooms"
  ON rooms
  FOR SELECT
  TO authenticated
  USING (true);

-- Bookings policies
CREATE POLICY "Users can read own bookings"
  ON bookings
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own bookings"
  ON bookings
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bookings"
  ON bookings
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admin can read all bookings"
  ON bookings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND email = 'admin@kadunapolytechnic.edu.ng'
    )
  );

CREATE POLICY "Admin can update all bookings"
  ON bookings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND email = 'admin@kadunapolytechnic.edu.ng'
    )
  );

-- Insert campus data
INSERT INTO campuses (name) VALUES
  ('Main Campus'),
  ('Sabo Campus'),
  ('Ugwan Rimi Campus'),
  ('Barnawa Campus'),
  ('CTVE Campus')
ON CONFLICT DO NOTHING;

-- Insert room data for each campus
DO $$
DECLARE
  campus_record RECORD;
  room_titles text[] := ARRAY['Imo Block', 'Kaduna Hall', 'Enugu Hall'];
  room_title text;
BEGIN
  FOR campus_record IN SELECT id, name FROM campuses LOOP
    FOREACH room_title IN ARRAY room_titles LOOP
      INSERT INTO rooms (campus_id, title, amenities, available)
      VALUES (
        campus_record.id,
        room_title,
        ARRAY['Study Table', 'Wardrobe', 'Bed'],
        true
      )
      ON CONFLICT DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- Create storage bucket for documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT DO NOTHING;

-- Storage policies
CREATE POLICY "Users can upload own documents"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can read own documents"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Admin can read all documents"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents' AND
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND email = 'admin@kadunapolytechnic.edu.ng'
    )
  );