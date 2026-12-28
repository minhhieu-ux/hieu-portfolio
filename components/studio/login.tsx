"use client";

import { useState } from "react";
import { api } from "./api";
import { card, primary } from "./ui";

export function Login({ onIn }: { onIn: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Middle>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const password = new FormData(e.currentTarget).get("password");
          setBusy(true);
          setError("");
          try {
            await api("/login", {
              method: "POST",
              body: JSON.stringify({ password }),
            });
            onIn();
          } catch (e) {
            setError((e as Error).message);
            setBusy(false);
          }
        }}
      >
        <h1 className="text-[22px] font-medium">Studio</h1>
        {/* (so a password manager knows what the password is for) */}
        <input
          name="username"
          autoComplete="username"
          defaultValue="studio"
          hidden
          readOnly
        />
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          Mật khẩu
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            autoFocus
            className="h-11 rounded-lg border border-black/15 px-3 text-[16px] outline-none focus:border-black/50"
          />
        </label>
        {error && (
          <p role="alert" className="text-[13px] font-medium text-[#b3361a]">
            {error}
          </p>
        )}
        <button className={primary} disabled={busy}>
          {busy ? "Đang vào…" : "Đăng nhập"}
        </button>
      </form>
    </Middle>
  );
}

export function Setup() {
  return (
    <Middle>
      <h1 className="text-[22px] font-medium">Studio chưa được cài đặt</h1>
      <p className="mt-3 text-[14px] leading-[1.55] text-black/70">
        Trên Vercel, vào Settings → Environment Variables, thêm hai biến rồi
        deploy lại:
      </p>
      <ul className="mt-3 flex list-disc flex-col gap-2 pl-4 text-[14px] leading-[1.5]">
        <li>
          <b className="font-medium">STUDIO_PASSWORD</b>: mật khẩu, ít nhất 14
          ký tự
        </li>
        <li>
          <b className="font-medium">STUDIO_GITHUB_TOKEN</b>: khoá GitHub chỉ
          cho repo của web, quyền Contents (đọc và ghi) và Commit statuses (đọc)
        </li>
      </ul>
    </Middle>
  );
}

export function Middle({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-full place-items-center p-4">
      <div className={`${card} w-full max-w-[400px]`}>{children}</div>
    </div>
  );
}
