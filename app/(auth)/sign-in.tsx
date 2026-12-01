import { useAuth, useSignIn } from "@clerk/expo";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Image, ScrollView, Text, View } from "react-native";
import CustomButton from "../../components/CustomButton";
import InputField from "../../components/InputField";
import OAuth from "../../components/OAuth";
import { icons, images } from "../../constants";

export default function SignInScreen() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const router = useRouter();
  const { isLoaded } = useAuth();
  const { signIn, fetchStatus } = useSignIn();

  const onSignInPress = async () => {
    if (!isLoaded || !signIn) return;
    const { error } = await signIn.password({
      emailAddress: form.email, // or `identifier: emailAddress`
      password: form.password,
    });
    if (error) {
      console.error(JSON.stringify(error, null, 2));
      return;
    }
    if (signIn.status === "complete") {
      const { error: finalizeError } = await signIn.finalize();
      if (finalizeError) {
        console.error(JSON.stringify(finalizeError, null, 2));
        return;
      }
      router.replace("/");
    } else {
      // Handle other states like "needs_second_factor" or "needs_client_trust"
      console.error(JSON.stringify(signIn, null, 2));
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
      </View>
    </ScrollView>
  );
}
