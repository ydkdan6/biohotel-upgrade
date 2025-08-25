export interface User {
  id: string;
  full_name: string;
  email: string;
  level: '100' | '200' | '300' | '400';
  department: 'Computer Science' | 'SLT' | 'Civil Engineering' | 'Mass Comm' | 'Printing' | 'Agric Tech';
  fingerprint_enrolled: boolean;
  created_at: string;
}

export interface Campus {
  id: string;
  name: string;
  rooms: Room[];
}

export interface Room {
  id: string;
  campus_id: string;
  title: string;
  amenities: string[];
  available: boolean;
}

export interface Booking {
  id: string;
  user_id: string;
  room_id: string;
  room_number: number;
  floor: 'first' | 'second' | 'third' | 'last';
  student_picture?: string;
  fees_receipt?: string;
  payment_status: 'pending' | 'completed' | 'failed';
  admin_approval: 'pending' | 'approved' | 'rejected';
  payment_reference?: string;
  amount: number;
  created_at: string;
  user?: User;
  room?: Room;
}

export interface PaymentData {
  reference: string;
  amount: number;
  email: string;
  publicKey: string;
}