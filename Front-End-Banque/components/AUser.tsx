import User from '../types/User';
import { StyleSheet, Text, View } from 'react-native';

interface AUserProps {
  user: User;
}

const AUser = ({ user }: AUserProps) => {
  return (
    <View style={styles.account}>
      <Text style={styles.name}>
        {user.firstName} {user.lastName}
      </Text>
      <Text>{user.email}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  account: {
    padding: 15,
    marginVertical: 5,
    borderWidth: 1,
    borderRadius: 5,
  },
  name: {
    fontSize: 18,
  },
});

export default AUser;
