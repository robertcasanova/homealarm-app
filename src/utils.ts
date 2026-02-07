export function getDeviceFromTopic(topic: string) {
  return topic.split('/')[1]!;
}