import { Avatar, Text, Flex, Button } from '@chakra-ui/react'
//import {Link as RouterLink} from 'react-router-dom';
import React from 'react'
import useLogout from '../../hooks/useLogout';
import useAuthStore from '../../store/authStore';
import { Link } from 'react-router-dom';

const SuggestedHeader = () => {
  const {handleLogout,isLoggingout}=useLogout();
  const authUser=useAuthStore((state)=>state.user);
  if (!authUser) {
    return null; // Or handle the case where authUser is not available
  }
  return (
    <Flex justifyContent={"space-between"} alignItems={"center"} w={"full"}>
        <Flex alignItems={"center"} gap={2}>
        <Link to={`${authUser.username}`}>
            <Avatar  size={"lg"} src={authUser.profilePicURL}/>
            </Link>
            <Link to={`${authUser.username}`}>
              <Text fontSize={12} fontWeight={"bold"}>
                {authUser.username}
              </Text>
            </Link>
            </Flex>
            <Button
            size={"xs"}
            background={"transparent"}
            _hover={{background:"transparent"}}
            fontSize={14}
            fontWeight={"medium"}
            color={"blue.400"}
            onClick={handleLogout}
            isLoading={isLoggingout}
            cursor={"pointer"}>
            Logout
            </Button>
            </Flex>
  )
  
  {/*return (
    <Flex justifyContent={"space-between"} alignItems={"center"} w={"full"}>
        <Flex alignItems={"center"} gap={2}>
            <Avatar name='As a programmer' size={"lg"} src='/profilepic.png'/>
            <Text fontSize={12} fontWeight={"bold"}>
            asaprogrammer_
            </Text>
        </Flex>
        <Link as={RouterLink} to={"/auth"} fontSize={14} fontWeight={"medium"} color={"blue.400"} cursor={"pointer"}>
            Logout
        </Link>
    </Flex>
  )*/}
}

export default SuggestedHeader
