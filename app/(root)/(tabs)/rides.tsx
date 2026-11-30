import { Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function RidesScreen() {
  return (
    <SafeAreaView className="flex-1 items-center justify-center bg-white">
      <Text className="text-red-500">Rides Screen</Text>
    </SafeAreaView>
  );
}
