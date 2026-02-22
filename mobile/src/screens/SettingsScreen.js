import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';

export default function SettingsScreen({ navigation }) {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account Settings</Text>
        
        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Change Password</Text>
          <Text style={styles.settingArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Two-Factor Authentication</Text>
          <Text style={styles.settingArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Connected Accounts</Text>
          <Text style={styles.settingArrow}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Privacy</Text>
        
        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Last Seen</Text>
          <Text style={styles.settingValue}>Everyone</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Profile Photo</Text>
          <Text style={styles.settingValue}>Everyone</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Read Receipts</Text>
          <View style={styles.toggle}>
            <View style={[styles.toggleKnob, styles.toggleKnobActive]} />
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        
        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Message Notifications</Text>
          <View style={styles.toggle}>
            <View style={[styles.toggleKnob, styles.toggleKnobActive]} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Call Notifications</Text>
          <View style={styles.toggle}>
            <View style={[styles.toggleKnob, styles.toggleKnobActive]} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Sound</Text>
          <Text style={styles.settingValue}>Default</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Data & Storage</Text>
        
        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Storage Usage</Text>
          <Text style={styles.settingValue}>245 MB</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Clear Cache</Text>
          <Text style={styles.settingArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Auto-Download Media</Text>
          <Text style={styles.settingValue}>Wi-Fi Only</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Server</Text>
        
        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Server Address</Text>
          <Text style={styles.settingValue}>176.32.37.47:1111</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingText}>Connection Status</Text>
          <Text style={[styles.settingValue, styles.connected]}>Connected</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Moonside Messenger v1.0.0</Text>
        <Text style={styles.footerText}>© 2024 Moonside. All rights reserved.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#313338',
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6d6f78',
    textTransform: 'uppercase',
    marginBottom: 12,
    marginLeft: 4,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2b2d31',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  settingText: {
    flex: 1,
    fontSize: 15,
    color: '#f2f3f5',
  },
  settingValue: {
    fontSize: 14,
    color: '#b5bac1',
  },
  settingArrow: {
    fontSize: 24,
    color: '#6d6f78',
  },
  connected: {
    color: '#23a559',
  },
  toggle: {
    width: 44,
    height: 24,
    backgroundColor: '#1e1f22',
    borderRadius: 12,
    justifyContent: 'center',
    padding: 2,
  },
  toggleKnob: {
    width: 20,
    height: 20,
    backgroundColor: '#fff',
    borderRadius: 10,
  },
  toggleKnobActive: {
    alignSelf: 'flex-end',
    backgroundColor: '#5865f2',
  },
  footer: {
    alignItems: 'center',
    padding: 32,
  },
  footerText: {
    fontSize: 12,
    color: '#6d6f78',
    textAlign: 'center',
    marginBottom: 4,
  },
});
