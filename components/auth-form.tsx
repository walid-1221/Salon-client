"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, Image as ImageIcon, LoaderCircle, Lock, Mail, User } from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { BASE_URL } from "@/lib/api"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"

export type AuthMode = "signin" | "signup"

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const PASSWORD_MIN = 6

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56V6.63H1.29a12 12 0 0 0 0 10.74l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.63l3.98 3.09C6.22 6.87 8.87 4.77 12 4.77Z"
      />
    </svg>
  )
}

function passwordError(password: string): string | null {
  if (password.length < PASSWORD_MIN) {
    return `Password must be at least ${PASSWORD_MIN} characters.`
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
    return "Password must contain at least one uppercase and one lowercase letter."
  }
  return null
}

async function uploadProfileImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image file.")
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image is too large. Maximum size is 5 MB.")
  }

  const body = new FormData()
  body.append("image", file)

  const response = await fetch(`${BASE_URL}/uploads/image`, {
    method: "POST",
    body,
    credentials: "include",
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error((data as { error?: string })?.error || "Profile image upload failed.")
  }

  const url = (data as { url?: string })?.url
  if (!url) throw new Error("The image host did not return an image URL.")
  return url
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const [showPassword, setShowPassword] = React.useState(false)
  const [rememberMe, setRememberMe] = React.useState(true)
  const [pending, setPending] = React.useState<"email" | "google" | null>(null)
  const [imagePreview, setImagePreview] = React.useState("")
  const isSignin = mode === "signin"
  const isLoading = pending !== null
  const router = useRouter()

  React.useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) URL.revokeObjectURL(imagePreview)
    }
  }, [imagePreview])

  React.useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("blocked")) {
      toast.add({
        type: "error",
        title: "Account blocked",
        description: "This account cannot access the dashboard. Contact an administrator.",
      })
    }
  }, [])

  function handleImageChange(file: File | undefined) {
    if (imagePreview.startsWith("blob:")) URL.revokeObjectURL(imagePreview)
    if (!file) {
      setImagePreview("")
      return
    }
    if (!file.type.startsWith("image/")) {
      toast.add({ type: "error", title: "Invalid image", description: "Please select an image file." })
      setImagePreview("")
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.add({ type: "error", title: "Image too large", description: "Maximum size is 5 MB." })
      setImagePreview("")
      return
    }
    setImagePreview(URL.createObjectURL(file))
  }

  async function handleGoogleSignIn() {
    setPending("google")
    try {
      // After Google sign-in, return to the SalonBook home page.
      const { error: authError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      })
      if (authError) {
        toast.add({
          type: "error",
          title: "Google sign-in failed",
          description: authError.message ?? "Unable to continue with Google.",
        })
      }
    } catch (cause) {
      toast.add({
        type: "error",
        title: "Google sign-in failed",
        description: cause instanceof Error ? cause.message : "Unable to continue with Google.",
      })
    } finally {
      setPending(null)
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending("email")

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get("email") ?? "").trim()
    const password = String(formData.get("password") ?? "")
    const name = String(formData.get("name") ?? "").trim()
    const imageFile = formData.get("image")

    try {
      if (!isSignin) {
        const invalidPassword = passwordError(password)
        if (invalidPassword) throw new Error(invalidPassword)
        if (!(imageFile instanceof File) || imageFile.size === 0) {
          throw new Error("A profile image is required.")
        }
      }

      if (isSignin) {
        const { error: authError } = await authClient.signIn.email({
          email,
          password,
          rememberMe,
          callbackURL: "/",
        })
        if (authError) {
          throw new Error(authError.message ?? "Incorrect email or password.")
        }
      } else {
        const image = await uploadProfileImage(imageFile as File)
        const { error: authError } = await authClient.signUp.email({
          name,
          email,
          password,
          image,
          callbackURL: "/",
        })
        if (authError) {
          throw new Error(authError.message ?? "Unable to create your account.")
        }
      }

      toast.add({
        type: "success",
        title: isSignin ? "Welcome back" : "Account created",
        description: isSignin ? "Signed in successfully." : "Your SalonBook account is ready.",
      })
      router.replace("/")
      router.refresh()
    } catch (cause) {
      toast.add({
        type: "error",
        title: isSignin ? "Sign in failed" : "Sign up failed",
        description: cause instanceof Error ? cause.message : "Please try again.",
      })
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Button
        type="button"
        variant="outline"
        onClick={handleGoogleSignIn}
        disabled={isLoading}
        className="h-11 w-full rounded-sm border-white/15 bg-white text-[0.9rem] font-semibold text-[#1f1f1f] hover:bg-white/90"
      >
        {pending === "google" ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <GoogleIcon className="size-4" />
        )}
        Continue with Google
      </Button>

      <div className="relative">
        <Separator className="bg-white/10" />
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#0b0a09] px-3 text-[0.65rem] font-medium tracking-[0.16em] text-white/35 uppercase">
          or continue with email
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {!isSignin && (
          <>
            <div className="space-y-2">
              <Label htmlFor="auth-name" className="text-white/70">
                Full name
              </Label>
              <div className="relative">
                <User className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/35" />
                <Input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  placeholder="Alex Carter"
                  className="h-11 border-white/10 bg-white/5 pl-9 text-white placeholder:text-white/30 focus-visible:border-brand"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="auth-image" className="text-white/70">
                Profile image <span className="text-brand">*</span>
              </Label>
              <div className="relative">
                <ImageIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/35" />
                <Input
                  id="auth-image"
                  name="image"
                  type="file"
                  accept="image/*"
                  required
                  onChange={(event) => handleImageChange(event.target.files?.[0])}
                  className="h-11 border-white/10 bg-white/5 pl-9 text-white file:mr-3 file:rounded-sm file:border-0 file:bg-brand file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>
              {imagePreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imagePreview} alt="Profile preview" className="h-20 w-20 rounded-md object-cover" />
              ) : (
                <p className="text-xs text-white/35">Upload an image file (max 5 MB).</p>
              )}
            </div>
          </>
        )}

        <div className="space-y-2">
          <Label htmlFor="auth-email" className="text-white/70">
            Email address
          </Label>
          <div className="relative">
            <Mail className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/35" />
            <Input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              className="h-11 border-white/10 bg-white/5 pl-9 text-white placeholder:text-white/30 focus-visible:border-brand"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="auth-password" className="text-white/70">
              Password
            </Label>
            {isSignin && (
              <a
                href="/forgot-password"
                className="text-xs font-medium text-brand hover:underline"
              >
                Forgot password?
              </a>
            )}
          </div>
          <div className="relative">
            <Lock className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/35" />
            <Input
              id="auth-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignin ? "current-password" : "new-password"}
              required
              minLength={isSignin ? undefined : PASSWORD_MIN}
              pattern={isSignin ? undefined : "^(?=.*[a-z])(?=.*[A-Z]).{6,}$"}
              title={isSignin ? undefined : "At least 6 characters with one uppercase and one lowercase letter"}
              placeholder={isSignin ? "Your password" : "At least 6 characters, upper + lower case"}
              className="h-11 border-white/10 bg-white/5 pr-10 pl-9 text-white placeholder:text-white/30 focus-visible:border-brand"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-sm text-white/40 transition-colors hover:text-white"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {!isSignin && (
            <p className="text-xs text-white/35">
              Minimum 6 characters, including one uppercase and one lowercase letter.
            </p>
          )}
        </div>

        {isSignin ? (
          <label className="flex items-center gap-2 text-sm text-white/55">
            <Checkbox
              name="remember"
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked === true)}
              className="border-white/20 data-checked:border-brand data-checked:bg-brand"
            />
            Remember me
          </label>
        ) : (
          <p className="text-xs leading-relaxed text-white/35">
            By creating an account you agree to our{" "}
            <a href="/terms" className="text-white/60 underline underline-offset-2 hover:text-brand-hover">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href="/privacy" className="text-white/60 underline underline-offset-2 hover:text-brand-hover">
              Privacy Policy
            </a>
            .
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={isLoading}
          className="h-11 w-full rounded-sm bg-brand text-sm font-semibold text-white hover:bg-brand-hover"
        >
          {pending === "email" && <LoaderCircle className="size-4 animate-spin" />}
          {isSignin ? "Sign In" : "Create Account"}
        </Button>
      </form>

      <p className="text-center text-sm text-white/45">
        {isSignin ? "New to SalonBook?" : "Already have an account?"}{" "}
        <Link href={isSignin ? "/signup" : "/signin"} className="font-medium text-brand hover:underline">
          {isSignin ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </div>
  )
}
