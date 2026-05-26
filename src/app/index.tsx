import { StyleSheet, View } from 'react-native';

import { NeonDashGame } from '@/components/neon-dash-game';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <NeonDashGame />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000814',
  },
});

