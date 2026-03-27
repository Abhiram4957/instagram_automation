import {
  ClerkProvider,
  SignInButton,
  SignedIn,
  SignedOut,
  UserButton,
  useAuth,
  useUser,
} from '@clerk/clerk-react';

import { AuthContext, useAppAuth } from './auth-context';

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const normalizeRole = (role) => {
  if (!role) {
    return 'project_manager';
  }

  return String(role).toLowerCase().replace(/\s+/g, '_');
};

function ClerkSessionProvider({ children }) {
  const { isLoaded, getToken } = useAuth();
  const { user } = useUser();

  const value = {
    mode: 'clerk',
    isLoaded,
    isSignedIn: Boolean(user),
    user: user
      ? {
          id: user.id,
          name: user.fullName || user.username || user.primaryEmailAddress?.emailAddress || 'Clerk User',
          role: normalizeRole(
            user.publicMetadata?.role || user.unsafeMetadata?.role || user.privateMetadata?.role,
          ),
        }
      : null,
    getToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function DemoSessionProvider({ children }) {
  return (
    <AuthContext.Provider
      value={{
        mode: 'demo',
        isLoaded: true,
        isSignedIn: true,
        user: {
          id: 'demo-pm',
          name: 'Demo Project Manager',
          role: 'project_manager',
        },
        getToken: async () => null,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function AppProviders({ children }) {
  if (!clerkPublishableKey) {
    return <DemoSessionProvider>{children}</DemoSessionProvider>;
  }

  return (
    <ClerkProvider publishableKey={clerkPublishableKey}>
      <ClerkSessionProvider>{children}</ClerkSessionProvider>
    </ClerkProvider>
  );
}

export function AuthActions() {
  const auth = useAppAuth();

  if (auth.mode === 'demo') {
    return (
      <div className="rounded-full border border-coral/20 bg-coral/10 px-4 py-2 text-sm font-medium text-ink">
        Demo PM Session
      </div>
    );
  }

  return (
    <>
      <SignedOut>
        <SignInButton mode="modal">
          <button className="primary-button" type="button">
            Sign In
          </button>
        </SignInButton>
      </SignedOut>
      <SignedIn>
        <UserButton afterSignOutUrl="/" />
      </SignedIn>
    </>
  );
}

export function AuthGate({ children }) {
  const auth = useAppAuth();

  if (auth.mode === 'demo' || auth.isSignedIn) {
    return children;
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="max-w-xl rounded-shell border border-slate/10 bg-white/90 p-8 text-center shadow-float">
        <p className="field-label">Authentication</p>
        <h1 className="mt-3 font-display text-4xl text-ink">InstaFlow AI</h1>
        <p className="mt-3 text-sm leading-6 text-slate/70">
          Sign in with Clerk to access the project manager dashboard, scheduling tools,
          and collaboration workspace.
        </p>
        <div className="mt-6 flex justify-center">
          <AuthActions />
        </div>
      </div>
    </div>
  );
}
