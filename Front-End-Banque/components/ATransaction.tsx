import Transaction from '../types/Transaction';
import { StyleSheet, Text, View } from 'react-native';

interface ATransactionProps {
  transaction: Transaction;
}

//const de la modale pour l'ajout de fonds, fait avec aide d'AI
// lien conversation : https://chatgpt.com/s/cx_6b036f6b0c6c8191a40455da541aa956
const ATransaction = ({ transaction }: ATransactionProps) => {
  const { sender, receiver } = transaction;

  return (
    <View style={styles.transaction}>
      <Text style={styles.name}>
        Expéditeur:{' '}
        {sender
          ? `${sender.firstName} ${sender.lastName}`
          : 'Expéditeur inconnu'}
      </Text>
      <Text style={styles.name}>
        Destinataire:{' '}
        {receiver
          ? `${receiver.firstName} ${receiver.lastName}`
          : 'Destinataire inconnu'}
      </Text>
      <Text style={styles.name}>Montant: {transaction.amount.toFixed(2)}$</Text>
      <Text style={styles.name}>Date: {transaction.date}</Text>

      {/* Creation de la modale pour l'ajout/depot fait avec aide d'AI */}
    </View>
  );
};

const styles = StyleSheet.create({
  transaction: {
    padding: 15,
    marginVertical: 5,
    borderWidth: 1,
    borderRadius: 5,
  },
  name: {
    fontSize: 18,
  },
});

export default ATransaction;
