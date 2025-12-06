import { useRouter } from 'expo-router';
import {
  onAuthStateChanged,
  signOut,
  User
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where
} from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../../firebaseConfig';

interface Item {
  id: string;
  name: string;
  description: string;
  tag: string;
  createdBy: {
    uid: string;
    email: string;
  };
  createdAt: Timestamp;
}

export default function Menu() {
  const router = useRouter();
  const [itemName, setItemName] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [itemTag, setItemTag] = useState('');
  const [message, setMessage] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user: User | null) => {
      if (user) {
        setUserEmail(user.email);

        const q = query(
          collection(db, 'items'),
          where('createdBy.uid', '==', user.uid)
        );

        const itemsUnsubscribe = onSnapshot(q, (snapshot) => {
          const userItems: Item[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data() as Omit<Item, 'id'>;
            userItems.push({
              id: doc.id,
              ...data
            });
          });
          setItems(userItems);
        });

        return itemsUnsubscribe;
      } else {
        router.replace('/(tabs)');
      }
    });

    return unsubscribe;
  }, []);

  function openFormForEdit(item: Item) {
    setItemName(item.name);
    setItemDescription(item.description);
    setItemTag(item.tag);
    setEditingItemId(item.id);
    setShowForm(true);
  }

  async function handleSubmit() {
    if (!itemName || !itemDescription || !itemTag) {
      setMessage('Please fill out all fields.');
      return;
    }

    const currentUser = auth.currentUser;

    try {
      if (editingItemId) {
        await updateDoc(doc(db, 'items', editingItemId), {
          name: itemName,
          description: itemDescription,
          tag: itemTag,
        });
        setMessage(`Item "${itemName}" updated successfully!`);
      } else {
        await addDoc(collection(db, 'items'), {
          name: itemName,
          description: itemDescription,
          tag: itemTag,
          createdBy: {
            uid: currentUser?.uid,
            email: currentUser?.email,
          },
          createdAt: serverTimestamp(),
        });
        setMessage(`Item "${itemName}" submitted successfully!`);
      }

      setItemName('');
      setItemDescription('');
      setItemTag('');
      setEditingItemId(null);
      setShowForm(false);
      setMessage('');
    } catch (error: any) {
      setMessage(`Error: ${error.message}`);
    }
  }

  function confirmDelete(itemId: string) {
    Alert.alert(
      'Delete Item',
      'Are you sure you want to delete this item?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => handleDelete(itemId),
        },
      ],
      { cancelable: true }
    );
  }

  async function handleDelete(itemId: string) {
    try {
      await deleteDoc(doc(db, 'items', itemId));
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.subtitle}>Logged in as {userEmail}</Text>

        <TouchableOpacity
          style={styles.addItemContainer}
          onPress={() => setShowForm(true)}
        >
          <Text style={styles.plusIcon}>＋</Text>
          <Text style={styles.addItemText}>Add New Item</Text>
        </TouchableOpacity>

        <Modal
          visible={showForm}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowForm(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {editingItemId ? 'Edit Item' : 'Add New Item'}
              </Text>

              <TextInput
                style={styles.input}
                placeholder="Item Name"
                placeholderTextColor="#999"
                value={itemName}
                onChangeText={setItemName}
              />
              <TextInput
                style={styles.input}
                placeholder="Item Description"
                placeholderTextColor="#999"
                value={itemDescription}
                onChangeText={setItemDescription}
              />
              <TextInput
                style={styles.input}
                placeholder="Item Tag"
                placeholderTextColor="#999"
                value={itemTag}
                onChangeText={setItemTag}
              />

              {message ? <Text style={styles.message}>{message}</Text> : null}

              <TouchableOpacity style={styles.button} onPress={handleSubmit}>
                <Text style={styles.buttonText}>
                  {editingItemId ? 'Update' : 'Submit'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.secondaryButton]}
                onPress={() => {
                  setShowForm(false);
                  setEditingItemId(null);
                  setItemName('');
                  setItemDescription('');
                  setItemTag('');
                  setMessage('');
                }}
              >
                <Text style={[styles.buttonText, styles.secondaryButtonText]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Text style={styles.sectionTitle}>Your Items</Text>
        {items.length === 0 ? (
          <Text style={styles.noItems}>No items submitted yet.</Text>
        ) : (
          <View style={styles.itemsContainer}>
            {items.map(item => (
              <View key={item.id} style={styles.itemCard}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemDescription}>{item.description}</Text>
                <Text style={styles.itemTag}>#{item.tag}</Text>

                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.cardButton}
                    onPress={() => openFormForEdit(item)}
                  >
                    <Text style={styles.cardButtonText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.cardButton, styles.deleteButton]}
                    onPress={() => confirmDelete(item.id)}
                  >
                    <Text style={[styles.cardButtonText, styles.deleteButtonText]}>
                      Delete
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={[styles.button, styles.logoutButton]}
          onPress={() => signOut(auth).then(() => router.replace('/(tabs)'))}
        >
          <Text style={styles.buttonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f0fdfa' // Light teal background
  },
  scrollContent: { padding: 20, paddingBottom: 40 },
  subtitle: {
    fontSize: 18,
    color: '#14b8a6', // Teal
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: '600'
  },
  addItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    justifyContent: 'center',
    backgroundColor: '#14b8a6', // Teal
    padding: 15,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  plusIcon: {
    fontSize: 40,
    color: '#fff',
    marginRight: 10,
  },
  addItemText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    width: '90%',
    maxWidth: 420,
    borderWidth: 3,
    borderColor: '#14b8a6', // Teal border
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '600',
    color: '#14b8a6', // Teal
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    borderWidth: 2,
    borderColor: '#14b8a6', // Teal border
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fff',
  },
  message: { 
    color: '#ff6b35', // Orange
    textAlign: 'center', 
    marginBottom: 15,
    fontWeight: '600'
  },
  button: {
    backgroundColor: '#ff6b35', // Orange
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  buttonText: { 
    color: '#fff', 
    fontSize: 16, 
    fontWeight: '600' 
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#14b8a6', // Teal border
  },
  secondaryButtonText: { 
    color: '#14b8a6' // Teal text
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 10,
    color: '#14b8a6', // Teal
  },
  itemsContainer: {
    marginBottom: 20,
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#14b8a6', // Teal border
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  itemName: { 
    fontSize: 18, 
    fontWeight: '600', 
    color: '#14b8a6' // Teal
  },
  itemDescription: { 
    fontSize: 14, 
    color: '#666', 
    marginTop: 5 
  },
  itemTag: { 
    fontSize: 14, 
    color: '#ff6b35', // Orange
    marginTop: 5,
    fontWeight: '600'
  },
  cardActions: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginTop: 10 
  },
  cardButton: {
    backgroundColor: '#14b8a6', // Teal
    padding: 8,
    borderRadius: 6,
    flex: 1,
    marginHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardButtonText: { 
    color: '#fff', 
    fontSize: 14,
    fontWeight: '600'
  },
  deleteButton: {
    backgroundColor: '#ff6b35', // Orange
  },
  deleteButtonText: { 
    color: '#fff' 
  },
  noItems: { 
    textAlign: 'center', 
    color: '#999', 
    fontSize: 16, 
    marginBottom: 20 
  },
  logoutButton: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#14b8a6', // Teal border
  },
});