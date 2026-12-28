"use client";

import { useState } from "react";
import { api } from "./api";
import { card, primary, Text } from "./ui";

export function Login({ onIn }: { onIn: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Middle>
      <form
        className="flex flex-col gap-6"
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
        <h1 className="text-[24px] leading-8">Đăng nhập</h1>
        {/* (so a password manager knows what the password is for) */}
        <input
          name="username"
          autoComplete="username"
          defaultValue="studio"
          hidden
          readOnly
        />
        <Text
          label="Mật khẩu"
          bad={!!error}
          input={{
            name: "password",
            type: "password",
            autoComplete: "current-password",
            required: true,
            autoFocus: true,
          }}
        />
        {error && (
          <p role="alert" className="text-[14px] leading-5 text-(--md-error)">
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
  // (only ever drawn in the browser, after asking the server)
  if (["localhost", "127.0.0.1"].includes(location.hostname))
    return (
      <Middle>
        <h1 className="text-[24px] leading-8">Studio đang khoá</h1>
        <p className="mt-3 text-[14px] leading-[1.55] text-(--md-on-surface-variant)">
          Tắt máy chủ đang chạy rồi mở lại bằng <b>npm run dev</b>.
        </p>
      </Middle>
    );
  return (
    <Middle>
      <h1 className="text-[24px] leading-8">Studio chưa được cài đặt</h1>
      <p className="mt-3 text-[14px] leading-[1.55] text-(--md-on-surface-variant)">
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
      <div className={`${card} w-full max-w-[400px] rounded-[28px]! p-6!`}>
        {children}
      </div>
    </div>
  );
}
