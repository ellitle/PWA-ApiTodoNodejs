# Guide de creation de modale en react-native

Premierement, la modale est un composant de react-native, on peut donc l'appeler comme on appelle un useState. Il suffit de l'importer avant avec :
```import { Modal } from 'react-native';```

Par contre, étant donné que la modale est controllée par un useState, on va donc également utiliser le ```import { useState } from 'react';``` afin de pouvoir la controller.

## Creer une modale
On commence donc avec les imports du useState, Modal et les composants View, Text et Button afin de pouvoir interagir avec la modale :

```
import { useState } from 'react';
import { Modal, Button, Text, View } from 'react-native';
```

Une fois les imports fait, on commence avec la creation de la fonction de la modale ainsi que le comportement de la modale avec :

```
export default function MonEcran() {
  const [modaleVisible, setModaleVisible] = useState(false);
  const fermerModale = () => setModaleVisible(false);
}
```

Le useState permet de modifier la visibilite de la modale avec un booleen, soit *true* ou *false* et la fonction fermerModale sera bind sur le boutton Ok ou Annuler de la modale afin de refermer la modale une fois qu'on en aura plus besoin. 

Une fois ceux-ci pret, on peut ajouter le comportement et le visuel de la modale avec :

```
return (
    <View>
      <Button title="Ouvrir la modale" onPress={() => setModaleVisible(true)} />

      <Modal
        visible={modaleVisible}
        transparent
        animationType="fade"
        onRequestClose={fermerModale}
      >
        <View style={styles.fond}>
          <Text>Le contenu a afficher dans la modale, peut etre un peu n'importe quoi</Text>
          <Button title="Fermer" onPress={fermerModale} />
        </View>
      </Modal>
    </View>
);
```

Le premier boutton permet d'ouvrir la modale sur le mobile, la Modal utilise l'attribut visible controllé par la useState afin de changer *false* pour *true*. animationType est built-in dans Modale et permet un transition fluide.

Le paramêtre transparent laisse voir l’écran derrière la modale. onRequestClose permet aussi de fermer la modale avec le bouton ou le geste Retour sur Android. Encore une fois, le useState est utilise pour être remis a *false*.

## Exemple avec ma modale

Dans mon component [AAcount.tsx](../components/AAccount.tsx), j'ai

```
import { Button, Modal, TextInput, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';

...

const AAccount = ({ account, onAddFunds }: AAccountProps) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [amountAdded, setAmountAdded] = useState('');

  const closeModal = () => {
    setModalVisible(false);         Ma fermture de modale
  };

  const handleAddFunds = () => {
    const amount = Number(amountAdded.replace(',', '.'));
    onAddFunds(amount);                                     Ma gestion d'ajout de fonds
    closeModal(); ......................................... et le call pour la la fermeture une fois terminé
  };

  return (
    <View style={styles.account}>
      <Text style={styles.name}>{account.number ?? account.id}</Text>
      <Text>Solde : {account.balance.toFixed(2)}</Text>
      <Button
        title="Ajouter des fonds"
        color="#15803d"
        onPress={() => setModalVisible(true)} .............. Activation de la modale 
      />

      <Modal
        visible={modalVisible}
        animationType="slide" .............................. Ici je la fais slide (voir avec l'appli mobile )
        onRequestClose={closeModal} ........................ L'appel de fermeture si on fait un retour avec les actions android 
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Montant du dépôt</Text>

          <TextInput
            style={styles.modalInput}
            accessibilityLabel="Montant à ajouter"
            placeholder="Ex. 25,50"
            keyboardType="decimal-pad"
            value={amountAdded}
            onChangeText={setAmountAdded}
          />

          <Button title="Confirmer" color="#15803d" onPress={handleAddFunds} /> ........ Le call vers mon handleAddFunds qui lui call {closeModal}
          <Button title="Annuler" color="#ff6b16" onPress={closeModal} /> .............. Le call vers {closeModal} si on annule le dépôt dans mon cas
        </View>
      </Modal>
    </View>
  );
};
```