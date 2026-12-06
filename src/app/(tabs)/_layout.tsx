import { Tabs } from 'expo-router/tabs';
import { TabBar } from '../../ui/TabBar';
import { color } from '../../ui/theme';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.mist } }}
    >
      <Tabs.Screen name="index" options={{ title: 'Room' }} />
      <Tabs.Screen name="energy" options={{ title: 'Energy' }} />
      <Tabs.Screen name="activity" options={{ title: 'Activity' }} />
      <Tabs.Screen name="demo" options={{ title: 'Demo' }} />
    </Tabs>
  );
}
