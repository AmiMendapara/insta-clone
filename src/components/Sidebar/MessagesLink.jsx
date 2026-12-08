import { Badge, Box, Flex, Tooltip } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { RiMessengerLine } from "react-icons/ri";
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { firestore } from "../../firebase/firebase";
import useAuthStore from "../../store/authStore";

const MessagesLink = () => {
	const authUser = useAuthStore((state) => state.user);
	const [unreadCount, setUnreadCount] = useState(0);

	useEffect(() => {
		if (!authUser?.uid) return;
		const q = query(
			collection(firestore, "conversations"),
			where("participants", "array-contains", authUser.uid)
		);
		const unsubscribe = onSnapshot(q, (snapshot) => {
			let count = 0;
			snapshot.forEach((doc) => {
				const data = doc.data();
				if (Array.isArray(data.unreadBy) && data.unreadBy.includes(authUser.uid)) {
					count += 1;
				}
			});
			setUnreadCount(count);
		});
		return () => unsubscribe();
	}, [authUser?.uid]);

	return (
		<Tooltip hasArrow label={"Messages"} placement='right' ml={1} openDelay={500} display={{ base: "block", md: "none" }}>
			<Flex
				as={RouterLink}
				to={"/messages"}
				alignItems={"center"}
				gap={4}
				_hover={{ bg: "whiteAlpha.400" }}
				borderRadius={6}
				p={2}
				w={{ base: 10, md: "full" }}
				justifyContent={{ base: "center", md: "flex-start" }}
				position={"relative"}
			>
				<Box position={"relative"}>
					<RiMessengerLine size={25} />
					{unreadCount > 0 && (
						<Badge
							display={{ base: "flex", md: "none" }}
							position={"absolute"}
							top={-1}
							right={-1}
							bg={"red.500"}
							color={"white"}
							borderRadius={"full"}
							fontSize={"10px"}
							px={1.5}
						>
							{unreadCount}
						</Badge>
					)}
				</Box>
				<Box display={{ base: "none", md: "block" }}>Messages</Box>
				{unreadCount > 0 && (
					<Badge display={{ base: "none", md: "inline-flex" }} bg={"red.500"} color={"white"} borderRadius='full' px={2} fontSize='xs' ml='auto'>
						{unreadCount}
					</Badge>
				)}
			</Flex>
		</Tooltip>
	);
};

export default MessagesLink;
