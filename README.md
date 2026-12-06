# TaskFlow

TaskFlow is an Expo / React Native app for personal tasks and local team task testing.

## Run in Expo Go

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the app:

   ```bash
   npx expo start
   ```

3. Scan the QR code with Expo Go on your phone.

## What to test

- **My Tasks:** add tasks, set deadlines, star tasks, complete tasks, and clear completed tasks.
- **Starred view:** Clear all only removes completed starred tasks.
- **Lists:** delete a list and choose to move its tasks to another list or delete them.
- **Teams:** add members with an optional profile picture, assign tasks as a leader, reassign tasks, and check task history.
- **Member view:** switch the current user in Teams, see assigned task progress, and request more time.
- **Notifications:** change a team task deadline as a leader, then switch to the assigned member to see the notification.
- **Offline use:** personal tasks are saved on the device and work without internet.

Team data is saved on this device for testing. Real multi-phone sync and push notifications need a backend in a later phase.

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```
