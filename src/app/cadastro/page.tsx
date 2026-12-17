import { redirect } from 'next/navigation';

export default function RegistrationRedirect() {
  redirect('/login');
}
