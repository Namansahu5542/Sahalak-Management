"use client";

import { signOut } from "next-auth/react";

export default function LogoutButton({ className = "" }) {
  function confirmLogout() {
    if (!window.confirm("Are you sure you want to log out?")) return;
    if (!window.confirm("Confirm again: you will be signed out of Sahalak.")) return;
    signOut({ callbackUrl: "/" });
  }

  return <button type="button" onClick={confirmLogout} className={className}>Log out</button>;
}
