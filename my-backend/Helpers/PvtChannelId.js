export const getPvtChannelId = (user1, user2) => {
  return `chat:private:${[user1, user2].sort().join(":")}`;
};
