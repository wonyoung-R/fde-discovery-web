import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata = {
  title: "FDE Discovery | AI Meeting to MVP",
  description: "현장 미팅의 오디오부터 즉시 PRD와 앱 시제품(MVP)을 생성하는 FDE 플랫폼",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body className={outfit.className}>
        {children}
      </body>
    </html>
  );
}
