import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "cretax",
  description:
    "크리에이터·프리랜서 종합소득세 신고 도우미. 수입만 입력하면 AI가 신고 유형부터 절세 포인트까지 알려줍니다.",
  keywords: ["크리에이터", "세금신고", "종합소득세", "유튜버", "BJ", "인스타그램", "프리랜서"],
  openGraph: {
    title: "cretax",
    description: "크리에이터·프리랜서 종합소득세 신고 도우미",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="bg-gray-100 min-h-screen flex flex-col">
        <div className="flex-1 flex flex-col w-full max-w-[520px] mx-auto bg-white min-h-screen">
          {children}
        </div>
      </body>
    </html>
  );
}
