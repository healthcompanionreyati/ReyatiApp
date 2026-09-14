import { SignUp } from "@clerk/nextjs";
import RecoveryScreen from "@/app/components/RecoveryScreen";
import AuthEntry, { authAppearance } from "@/app/components/AuthEntry";

export const dynamic = "force-dynamic";

export default function SignUpPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <RecoveryScreen title="Account creation is not configured" message="This environment cannot open the identity service yet. No account or healthcare information has been changed." />;
  }
  return <AuthEntry mode="sign-up">
    <SignUp
      routing="path"
      path="/sign-up"
      signInUrl="/sign-in"
      fallbackRedirectUrl="/auth"
      appearance={authAppearance}
    />
  </AuthEntry>;
}
