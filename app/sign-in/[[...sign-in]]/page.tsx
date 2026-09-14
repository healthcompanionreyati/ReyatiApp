import { SignIn } from "@clerk/nextjs";
import RecoveryScreen from "@/app/components/RecoveryScreen";
import AuthEntry, { authAppearance } from "@/app/components/AuthEntry";

export const dynamic = "force-dynamic";

export default function SignInPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <RecoveryScreen title="Secure sign-in is not configured" message="This environment cannot open the identity service yet. No account or healthcare information has been changed." />;
  }
  return <AuthEntry mode="sign-in">
    <SignIn
      routing="path"
      path="/sign-in"
      signUpUrl="/sign-up"
      fallbackRedirectUrl="/auth"
      appearance={authAppearance}
    />
  </AuthEntry>;
}
