-- Kaduna Polytechnic Hostel Booking System Database Schema
-- This file contains the complete database schema for the hostel booking application

-- Create custom types
CREATE TYPE user_level AS ENUM ('100', '200', '300', '400');
CREATE TYPE user_department AS ENUM ('Computer Science', 'SLT', 'Civil Engineering', 'Mass Comm', 'Printing', 'Agric Tech');
CREATE TYPE floor_type AS ENUM ('first', 'second', 'third', 'last');
CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed');
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected');

-- Users table - stores student information
CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name text NOT NULL,
    email text UNIQUE NOT NULL,
    level user_level NOT NULL,
    department user_department NOT NULL,
    fingerprint_enrolled boolean DEFAULT false,
    created_at timestamptz DEFAULT now()
);

-- Campuses table - stores different campus locations
CREATE TABLE campuses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    created_at timestamptz DEFAULT now()
);

-- Rooms table - stores available rooms in each campus
CREATE TABLE rooms (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    campus_id uuid REFERENCES campuses(id) ON DELETE CASCADE,
    title text NOT NULL,
    amenities text[] DEFAULT ARRAY['Study Table', 'Wardrobe', 'Bed'],
    available boolean DEFAULT true,
    created_at timestamptz DEFAULT now()
);

-- Bookings table - stores student room reservations
CREATE TABLE bookings (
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

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_bookings_user_id ON bookings(user_id);
CREATE INDEX idx_bookings_room_id ON bookings(room_id);
CREATE INDEX idx_bookings_status ON bookings(admin_approval, payment_status);
CREATE INDEX idx_rooms_campus_id ON rooms(campus_id);

-- Insert initial campus data
INSERT INTO campuses (name) VALUES
    ('Main Campus'),
    ('Sabo Campus'),
    ('Ugwan Rimi Campus'),
    ('Barnawa Campus'),
    ('CTVE Campus');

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
            );
        END LOOP;
    END LOOP;
END $$;

-- Create admin user (you'll need to set this up in Supabase Auth)
-- Email: admin@kadunapolytechnic.edu.ng
-- Password: (set your own secure password)

-- Sample queries for testing:

-- Get all campuses with their rooms
-- SELECT c.name as campus_name, r.title as room_title, r.amenities
-- FROM campuses c
-- LEFT JOIN rooms r ON c.id = r.campus_id
-- ORDER BY c.name, r.title;

-- Get all bookings with user and room details
-- SELECT 
--     u.full_name,
--     u.email,
--     u.level,
--     u.department,
--     c.name as campus_name,
--     r.title as room_title,
--     b.room_number,
--     b.floor,
--     b.payment_status,
--     b.admin_approval,
--     b.amount,
--     b.created_at
-- FROM bookings b
-- JOIN users u ON b.user_id = u.id
-- JOIN rooms r ON b.room_id = r.id
-- JOIN campuses c ON r.campus_id = c.id
-- ORDER BY b.created_at DESC;