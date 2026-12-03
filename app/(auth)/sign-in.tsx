import { useAuth, useSignIn } from "@clerk/expo";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Image, Modal, ScrollView, Text, View } from "react-native";
import CustomButton from "../../components/CustomButton";
import InputField from "../../components/InputField";
import OAuth from "../../components/OAuth";
import { icons, images } from "../../constants";
import { getClerkErrorMessage } from "../../lib/auth";

export default function SignInScreen() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });
  const [verification, setVerification] = useState({
    state: "default",
    error: "",
    code: "",
  });

  const router = useRouter();
  const { isLoaded } = useAuth();
  const { signIn } = useSignIn();

  const finalizeSignIn = async () => {
    if (!signIn) return;
    const { error: finalizeError } = await signIn.finalize();
    if (finalizeError) {
      Alert.alert("Error", getClerkErrorMessage(finalizeError));
      return;
    }
    setVerification({ state: "default", error: "", code: "" });
    router.replace("/");
  };

  const onSignInPress = async () => {
    if (!isLoaded || !signIn) return;
    const { error } = await signIn.password({
      emailAddress: form.email,
      password: form.password,
    });
    if (error) {
      Alert.alert("Error", getClerkErrorMessage(error));
      return;
    }
    if (signIn.status === "complete") {
      await finalizeSignIn();
    } else if (
      signIn.status === "needs_client_trust" ||
      signIn.status === "needs_second_factor"
    ) {
      const { error: sendError } = await signIn.mfa.sendEmailCode();
      if (sendError) {
        Alert.alert("Error", getClerkErrorMessage(sendError));
        return;
      }
      setVerification({ state: "pending", error: "", code: "" });
    } else {
      Alert.alert(
        "Sign In Incomplete",
        `Unhandled sign-in status: ${signIn.status}`,
      );
    }
  };

  const handleVerifySecondFactor = async () => {
    if (!isLoaded || !signIn) return;
    const { error } = await signIn.mfa.verifyEmailCode({
      code: verification.code,
    });
    if (error) {
      setVerification((prev) => ({
        ...prev,
        error: getClerkErrorMessage(error),
      }));
      return;
    }
    if (signIn.status === "complete") {
      await finalizeSignIn();
    } else {
      setVerification((prev) => ({
        ...prev,
        error: `Unexpected status after verification: ${signIn.status}`,
      }));
    }
  };

  return (
    <ScrollView className="flex-1 bg-white">
      <View className="flex-1 bg-white">
        <View className="relative w-full h-[250px]">
          <Image source={images.signUpCar} className="z-0 w-full h-[250px]" />
          <Text className="text-2xl text-black font-JakartaSemiBold absolute bottom-5 left-5">
            Welcome back 👋
          </Text>
        </View>

        <View className="p-5">
          <InputField
            label={"Email"}
            placeholder="Enter your email"
            icon={icons.email}
            value={form.email}
            onChangeText={(value) => setForm({ ...form, email: value })}
          />
          <InputField
            label={"Password"}
            placeholder="Enter your password"
            icon={icons.lock}
            secureTextEntry={true}
            value={form.password}
            onChangeText={(value) => setForm({ ...form, password: value })}
          />

          <CustomButton
            title="Sign In"
            onPress={onSignInPress}
            className="mt-6"
          />

          <OAuth />
          <Link href={"/(auth)/sign-up"} asChild>
            <Text className="text-lg text-center text-general-200 mt-10">
              Don't have an account?{" "}
              <Text className="text-primary-500">Sign Up</Text>
            </Text>
          </Link>
        </View>

        <Modal
          visible={verification.state === "pending"}
          transparent
          animationType="fade"
          statusBarTranslucent
        >
          <View className="flex-1 justify-center bg-black/70 px-5">
            <View className="bg-white px-7 py-9 rounded-2xl min-h-[300px]">
              <Text className="font-JakartaExtraBold text-2xl mb-2">
                Verification
              </Text>
              <Text className="font-Jakarta mb-5">
                We've sent a verification code to {form.email}.
              </Text>
              <InputField
                label={"Code"}
                icon={icons.lock}
                placeholder={"123456"}
                value={verification.code}
                keyboardType="numeric"
                onChangeText={(code) =>
                  setVerification((prev) => ({ ...prev, code }))
                }
              />
              {verification.error ? (
                <Text className="text-red-500 text-sm mt-1">
                  {verification.error}
                </Text>
              ) : null}
              <CustomButton
                title="Verify Email"
                onPress={handleVerifySecondFactor}
                className="mt-5 bg-success-500"
              />
            </View>
          </View>
        </Modal>
      </View>
    </ScrollView>
  );
}
