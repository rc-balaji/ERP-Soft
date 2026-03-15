// app/layout.js
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

export const metadata = {
  title: "ERP System",
  description: "Enterprise Resource Planning",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}