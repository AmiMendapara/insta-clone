import {
	Avatar,
	Box,
	Button,
	Flex,
	Modal,
	ModalBody,
	ModalCloseButton,
	ModalContent,
	ModalHeader,
	ModalOverlay,
	Spinner,
	Text,
	VStack,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { firestore } from "../../firebase/firebase";
import { Link } from "react-router-dom";
import useFollowUser from "../../hooks/useFollowUser";
import useAuthStore from "../../store/authStore";

const FollowUserRow = ({ user, onClose }) => {
	const { isFollowing, isUpdating, handleFollowUser } = useFollowUser(user.uid);
	const authUser = useAuthStore((state) => state.user);

	return (
		<Flex justifyContent={"space-between"} alignItems={"center"} w={"full"}>
			<Flex alignItems={"center"} gap={3}>
				<Link to={`/${user.username}`} onClick={onClose}>
					<Avatar src={user.profilePicURL} size={"md"} />
				</Link>
				<VStack spacing={0.5} alignItems={"flex-start"}>
					<Link to={`/${user.username}`} onClick={onClose}>
						<Text fontSize={14} fontWeight={"bold"} _hover={{ textDecoration: "underline" }}>
							{user.username}
						</Text>
					</Link>
					<Text fontSize={12} color={"gray.400"}>
						{user.fullName}
					</Text>
				</VStack>
			</Flex>

			{authUser && authUser.uid !== user.uid && (
				<Button
					size={"xs"}
					bg={isFollowing ? "whiteAlpha.200" : "blue.500"}
					color={"white"}
					_hover={{ bg: isFollowing ? "whiteAlpha.300" : "blue.600" }}
					onClick={handleFollowUser}
					isLoading={isUpdating}
				>
					{isFollowing ? "Unfollow" : "Follow"}
				</Button>
			)}
		</Flex>
	);
};

const FollowListModal = ({ isOpen, onClose, title, userIds }) => {
	const [users, setUsers] = useState([]);
	const [isLoading, setIsLoading] = useState(false);

	useEffect(() => {
		const fetchUsers = async () => {
			if (!isOpen) return;
			if (!Array.isArray(userIds) || userIds.length === 0) {
				setUsers([]);
				return;
			}

			setIsLoading(true);
			try {
				const fetchedUsers = [];
				// Firestore 'in' query supports up to 30 IDs per batch
				for (let i = 0; i < userIds.length; i += 30) {
					const chunk = userIds.slice(i, i + 30);
					const q = query(collection(firestore, "users"), where("uid", "in", chunk));
					const querySnapshot = await getDocs(q);
					querySnapshot.forEach((doc) => {
						fetchedUsers.push({ id: doc.id, ...doc.data() });
					});
				}
				setUsers(fetchedUsers);
			} catch (error) {
				console.error("Error fetching follow list:", error);
			} finally {
				setIsLoading(false);
			}
		};

		fetchUsers();
	}, [isOpen, userIds]);

	return (
		<Modal isOpen={isOpen} onClose={onClose} isCentered size={"sm"}>
			<ModalOverlay />
			<ModalContent bg={"black"} border={"1px solid"} borderColor={"whiteAlpha.300"} color={"white"}>
				<ModalHeader textAlign={"center"} fontSize={"md"} borderBottom={"1px solid"} borderColor={"whiteAlpha.200"}>
					{title}
				</ModalHeader>
				<ModalCloseButton />
				<ModalBody py={4} maxH={"400px"} overflowY={"auto"}>
					{isLoading ? (
						<Flex justifyContent={"center"} py={6}>
							<Spinner size={"md"} />
						</Flex>
					) : users.length === 0 ? (
						<Box textAlign={"center"} py={6} color={"gray.500"} fontSize={"sm"}>
							No {title.toLowerCase()} yet.
						</Box>
					) : (
						<VStack spacing={4} alignItems={"stretch"}>
							{users.map((user) => (
								<FollowUserRow key={user.uid} user={user} onClose={onClose} />
							))}
						</VStack>
					)}
				</ModalBody>
			</ModalContent>
		</Modal>
	);
};

export default FollowListModal;
