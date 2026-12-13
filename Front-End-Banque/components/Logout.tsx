import { Button, StyleSheet, View } from 'react-native';

import useAuthService from '../composables/services/authService';

interface LogoutProps {
  onLogout: () => void;
}

const Logout = ({ onLogout }: LogoutProps) => {
  const { logout } = useAuthService();

  const handleLogout = async () => {
    await logout();
    onLogout();
  };

  return (
    <View style={styles.container}>
      <Button title="Déconnection" color="#15803d" onPress={handleLogout} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 15,
  },

  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },

  input: {
    borderWidth: 1,
    borderRadius: 5,
    padding: 10,
  },

  error: {
    fontSize: 14,
  },
});

export default Logout;
