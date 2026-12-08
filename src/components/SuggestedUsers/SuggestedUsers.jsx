import { Text, Flex, VStack } from '@chakra-ui/react';
import React, { useState } from 'react';
import SuggestedHeader from './SuggestedHeader';
import SuggestedUser from './SuggestedUser';
import useGetSuggestedUsers from '../../hooks/useGetSuggestedUsers';

const SuggestedUsers = () => {
  const { isLoading, suggestedUsers } = useGetSuggestedUsers();
  const [showAll, setShowAll] = useState(false);

  if (isLoading) return null;

  const displayedUsers = showAll ? suggestedUsers : suggestedUsers.slice(0, 5);

  return (
    <VStack py={8} px={6} gap={4}>
      <SuggestedHeader />
      {suggestedUsers.length !== 0 && (
        <Flex alignItems={"center"} justifyContent={"space-between"} w={"full"}>
          <Text fontSize={12} fontWeight={"bold"} color={"gray.500"}>
            Suggested for you
          </Text>
          {suggestedUsers.length > 5 && (
            <Text
              fontSize={12}
              fontWeight={"bold"}
              _hover={{ color: "gray.400" }}
              cursor={"pointer"}
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? "See Less" : "See All"}
            </Text>
          )}
        </Flex>
      )}
      {displayedUsers.map((user) => (
        <SuggestedUser user={user} key={user.id} />
      ))}
    </VStack>
  );
};

export default SuggestedUsers;
