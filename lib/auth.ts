import * as Linking from "expo-linking";
import { fetchAPI } from "./fetch";

export const getClerkErrorMessage = (err: unknown): string => {
  const error = err as any;
  if (Array.isArray(error?.errors) && error.errors.length > 0) {
    return error.errors[0]?.longMessage || error.errors[0]?.message;
  }
  if (Array.isArray(error?.cause) && error.cause.length > 0) {
    return (
      error.cause[0]?.longMessage ||
      error.cause[0]?.message ||
      String(error.cause[0])
    );
  }
  return (
    error?.cause?.longMessage ||
    error?.cause?.message ||
    error?.longMessage ||
    error?.message ||
    "Something went wrong. Please try again."
  );
};

export const googleOAuth = async (startOAuthFlow: any) => {
  try {
    const { createdSessionId, setActive, signUp } = await startOAuthFlow({
      redirectUrl: Linking.createURL("/(root)/(tabs)/home"),
    });

    if (createdSessionId) {
      if (setActive) {
        await setActive({ session: createdSessionId });

        if (signUp.createdUserId) {
          await fetchAPI("/(api)/user", {
            method: "POST",
            body: JSON.stringify({
              name: `${signUp.firstName} ${signUp.lastName}`,
              email: signUp.emailAddress,
              clerkId: signUp.createdUserId,
            }),
          });
        }

        return {
          success: true,
          code: "success",
          message: "You have successfully signed in with Google",
        };
      }
    }

    return {
      success: false,
      message: "An error occurred while signing in with Google",
    };
  } catch (err: any) {
    console.error(err);
    return {
      success: false,
      code: err.code,
      message: err?.errors[0]?.longMessage,
    };
  }
};
