import { useAuth } from "@clerk/expo";
import { CaptureMethod, useStripe } from "@stripe/stripe-react-native";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { images } from "../constants";
import { fetchAPI } from "../lib/fetch";
import { useLocationStore } from "../store";
import { PaymentProps } from "../types/type";
import CustomButton from "./CustomButton";

const Payment = ({
  fullName,
  email,
  amount,
  driverId,
  rideTime,
}: PaymentProps) => {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const {
    userAddress,
    userLongitude,
    userLatitude,
    destinationLatitude,
    destinationLongitude,
    destinationAddress,
  } = useLocationStore();

  const { userId } = useAuth();
  const [success, setSuccess] = useState<boolean>(false);

  const initializePaymentSheet = async (): Promise<boolean> => {
    const parsedAmount = Number(amount);
    const amountInCents = Math.round(parsedAmount * 100);

    if (!Number.isFinite(amountInCents) || amountInCents < 50) {
      Alert.alert(
        "Invalid Ride Price",
        "Ride price is unavailable or below $0.50. Please select a destination and driver first.",
      );
      return false;
    }

    const { error } = await initPaymentSheet({
      merchantDisplayName: "Taxi app.",
      intentConfiguration: {
        mode: {
          type: "payment",
          amount: amountInCents,
          currencyCode: "usd",
          captureMethod: CaptureMethod.Automatic,
        },
        confirmHandler: async (
          paymentMethod,
          shouldSavePaymentMethod,
          intentCreationCallback,
        ) => {
          try {
            const { paymentIntent, customer } = await fetchAPI(
              "/(api)/(stripe)/create",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  name: fullName || email.split("@")[0],
                  email: email,
                  amount: parsedAmount,
                  description:
                    userAddress && destinationAddress
                      ? `Taxi ride from ${userAddress} to ${destinationAddress}`
                      : "Taxi ride booking",
                  address: userAddress || undefined,
                  paymentMethodId: paymentMethod.id,
                }),
              },
            );

            if (!paymentIntent?.client_secret) {
              intentCreationCallback({
                error: {
                  code: "Failed",
                  message: "Unable to create payment intent.",
                  localizedMessage: "Unable to create payment intent.",
                },
              });
              return;
            }

            const { result } = await fetchAPI("/(api)/(stripe)/pay", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                payment_method_id: paymentMethod.id,
                payment_intent_id: paymentIntent.id,
                customer_id: customer,
                client_secret: paymentIntent.client_secret,
              }),
            });

            if (!result?.client_secret) {
              intentCreationCallback({
                error: {
                  code: "Failed",
                  message: "Payment confirmation failed.",
                  localizedMessage: "Payment confirmation failed.",
                },
              });
              return;
            }

            await fetchAPI("/(api)/(ride)/create", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                origin_address: userAddress,
                destination_address: destinationAddress,
                origin_latitude: userLatitude,
                origin_longitude: userLongitude,
                destination_latitude: destinationLatitude,
                destination_longitude: destinationLongitude,
                ride_time: Math.round(Number(rideTime || 5)),
                fare_price: amountInCents,
                payment_status: "paid",
                driver_id: driverId,
                user_id: userId,
              }),
            });

            intentCreationCallback({
              clientSecret: result.client_secret,
            });
          } catch (confirmError: any) {
            intentCreationCallback({
              error: {
                code: "Failed",
                message: confirmError?.message || "Payment failed.",
                localizedMessage: confirmError?.message || "Payment failed.",
              },
            });
          }
        },
      },
      returnURL: "taxiapp://book-ride",
    });

    if (error) {
      Alert.alert(`Payment init error (${error.code})`, error.message);
      return false;
    }

    return true;
  };

  const openPaymentSheet = async () => {
    const isInitialized = await initializePaymentSheet();
    if (!isInitialized) return;

    const { error } = await presentPaymentSheet();

    if (error) {
      Alert.alert(`Error code: ${error.code}`, error.message);
    } else {
      setSuccess(true);
    }
  };

  return (
    <>
      <CustomButton
        title="Confirm Ride"
        className="my-10"
        onPress={openPaymentSheet}
      />

      <Modal
        visible={success}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSuccess(false)}
      >
        <Pressable
          className="flex-1 justify-center bg-black/70 px-5"
          onPress={() => setSuccess(false)}
        >
          <Pressable
            className="flex flex-col items-center justify-center bg-white p-7 rounded-2xl"
            onPress={(e) => e.stopPropagation()}
          >
            <Image source={images.check} className="w-28 h-28 mt-5" />

            <Text className="text-2xl text-center font-JakartaBold mt-5">
              Booking placed successfully
            </Text>

            <Text className="text-md text-general-200 font-JakartaRegular text-center mt-3">
              Thank you for your booking. Your reservation has been successfully
              placed. Please proceed with your trip.
            </Text>

            <CustomButton
              title="Back Home"
              onPress={() => {
                setSuccess(false);
                router.push("/(root)/(tabs)/home");
              }}
              className="mt-5"
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

export default Payment;
