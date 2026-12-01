import { useAuth, useSignUp } from "@clerk/expo";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Image, Modal, ScrollView, Text, View } from "react-native";
import CustomButton from "../../components/CustomButton";
import InputField from "../../components/InputField";
import OAuth from "../../components/OAuth";
import { icons, images } from "../../constants";
import { getClerkErrorMessage } from "../../lib/auth";
import { fetchAPI } from "../../lib/fetch";

export default function SignUpScreen() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const { isLoaded, isSignedIn } = useAuth();
  const { signUp } = useSignUp();

  const [verification, setVerification] = useState({
    state: "default",
    error: "",
    code: "",
  });

  const onSignUpPress = async () => {
    if (!isLoaded) {
      return;
    }

    const { error } = await signUp.password({
      emailAddress: form.email,
      password: form.password,
    });
    if (error) {
      const errResponse = getClerkErrorMessage(error);
      Alert.alert("Error", errResponse);
      return;
    }

    const { error: sendError } = await signUp.verifications.sendEmailCode();
    if (sendError) {
      const errResponse = getClerkErrorMessage(error);
      Alert.alert("Error", errResponse);
      return;
    }

    setVerification({
      ...verification,
      state: "pending",
    });
  };

  const handleVerify = async () => {
    if (!isLoaded) {
      return;
    }
    const { error } = await signUp.verifications.verifyEmailCode({
      code: verification.code,
    });
    if (error) {
      const errResponse = getClerkErrorMessage(error);
      Alert.alert("Error", errResponse);
      return;
    }

    const clerkId = signUp.createdUserId;

    const { error: finalizeError } = await signUp.finalize();
    if (finalizeError) {
      const errResponse = getClerkErrorMessage(error);
      Alert.alert("Error", errResponse);
      return;
    }

    // Make api call to save data to the database
    await fetchAPI("/(api)/user", {
      method: "POST",
      body: JSON.stringify({
        name: form.name,
        email: form.email,
        clerkId: clerkId,
      }),
    });

    setVerification({ ...verification, state: "success" });
    setShowSuccessModal(true);
  };

  return (
    <ScrollView className="flex-1 bg-white">
      <View className="flex-1 bg-white">
        <View className="relative w-full h-[250px]">
          <Image source={images.signUpCar} className="z-0 w-full h-[250px]" />
          <Text className="text-2xl text-black font-JakartaSemiBold absolute bottom-5 left-5">
            Create Your Account
          </Text>
        </View>

        <View className="p-5">
          <InputField
            label={"Name"}
            placeholder="Enter your name"
            icon={icons.person}
            value={form.name}
            onChangeText={(value) => setForm({ ...form, name: value })}
          />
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
            title="Sign Up"
            onPress={onSignUpPress}
            className="mt-6"
          />

          <OAuth />
          <Link href={"/(auth)/sign-in"} asChild>
            <Text className="text-lg text-center text-general-200 mt-10">
              Already have an account?{" "}
              <Text className="text-primary-500">Sign In</Text>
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
                placeholder={"12345"}
                value={verification.code}
                keyboardType="numeric"
                onChangeText={(code) =>
                  setVerification({ ...verification, code })
                }
              />
              {verification.error && (
                <Text className="text-red-500 text-sm mt-1">
                  {verification.error}
                </Text>
              )}
              <CustomButton
                title="Verify Email"
                onPress={handleVerify}
                className="mt-5 bg-success-500"
              />
            </View>
          </View>
        </Modal>

        <Modal
          visible={showSuccessModal}
          transparent
          animationType="fade"
          statusBarTranslucent
        >
          <View className="flex-1 justify-center bg-black/70 px-5">
            <View className="bg-white px-7 py-9 rounded-2xl min-h-[300px]">
              <Image
                source={images.check}
                className="w-[110px] h-[110px] mx-auto my-5"
              />
              <Text className="text-3xl font-JakartaBold text-center">
                Verified
              </Text>
              <Text className="text-base text-gray-400 font-Jakarta text-center mt-2">
                You have successfully verified your account.
              </Text>
              <CustomButton
                title="Browse Home"
                onPress={() => {
                  setShowSuccessModal(false);
                  router.push(`/(root)/(tabs)/home`);
                }}
                className="mt-5"
              />
            </View>
          </View>
        </Modal>
      </View>
    </ScrollView>
  );
}
