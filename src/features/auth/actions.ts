"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";

import { auth, signIn, signOut } from "@/auth";
import { env } from "@/config/env";
import { routes } from "@/config/site";
import { actionError, formValues, type ActionResult } from "@/lib/action-result";
import { getString, patterns, validateForm } from "@/lib/validation";
import { addMockUser, findDemoUser, findMockUser } from "@/mocks/users";

import { landingPath, safeCallbackPath } from "./callback-url";

/**
 * Sign out of the app and, with Keycloak, of Keycloak too (federated logout via end_session).
 */
export async function signOutAction(): Promise<void> {
  if (env.authMode === "mock") {
    await signOut({ redirectTo: routes.signedOut });
    return;
  }

  const session = await auth();
  const idToken = session?.idToken;

  await signOut({ redirect: false });

  const logoutUrl = new URL(`${env.keycloakIssuer}/protocol/openid-connect/logout`);
  logoutUrl.searchParams.set("post_logout_redirect_uri", `${env.authUrl}/`);
  logoutUrl.searchParams.set("client_id", env.keycloakClientId);
  if (idToken) {
    logoutUrl.searchParams.set("id_token_hint", idToken);
  }
  redirect(logoutUrl.toString());
}

/** Mock-mode sign-in. A success redirects; only failures return. */
async function mockSignIn(data: Record<string, string>, formData: FormData): Promise<ActionResult> {
  // Only used to pick the landing page; signIn still checks the account and password.
  const account = data.demo ? findDemoUser(data.demo) : findMockUser(data.email ?? "");
  try {
    await signIn("credentials", {
      ...data,
      redirectTo: landingPath(
        account?.roles ?? [],
        safeCallbackPath(getString(formData, "callbackUrl")),
      ),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return actionError("The email or password is wrong.", undefined, { email: data.email ?? "" });
    }
    throw error; // the redirect
  }
  return { ok: true };
}

export async function loginAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  if (env.authMode !== "mock") redirect(routes.signIn);

  const demo = getString(formData, "demo");
  if (demo) return mockSignIn({ demo }, formData);

  const { values, fieldErrors, valid } = validateForm(formData, {
    email: {
      label: "Email",
      required: true,
      pattern: patterns.email,
      patternMessage: "Enter an email like name@example.com.",
    },
    password: { label: "Password", required: true },
  });
  if (!valid)
    return actionError("Check the highlighted fields.", fieldErrors, { email: values.email });

  return mockSignIn({ email: values.email, password: String(formData.get("password")) }, formData);
}

export async function registerAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  if (env.authMode !== "mock") redirect(routes.signIn);

  const { values, fieldErrors, valid } = validateForm(formData, {
    name: { label: "Full name", required: true, maxLength: 80 },
    email: {
      label: "Email",
      required: true,
      pattern: patterns.email,
      patternMessage: "Enter an email like name@example.com.",
    },
    password: { label: "Password", required: true, minLength: 8 },
  });
  if (!fieldErrors.email && findMockUser(values.email)) {
    fieldErrors.email = "An account with this email already exists.";
  }
  const keep = { name: values.name, email: values.email };
  if (!valid || fieldErrors.email)
    return actionError("Check the highlighted fields.", fieldErrors, keep);

  const password = String(formData.get("password"));
  addMockUser({ name: values.name, email: values.email, password });
  const data = formValues(formData);
  return mockSignIn({ email: data.email ?? values.email, password }, formData);
}
