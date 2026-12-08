import { Avatar, Badge, Box, Button, Flex, Image, Modal, ModalBody, ModalCloseButton, ModalContent, ModalHeader, ModalOverlay, Spinner, Text, Tooltip, useDisclosure, VStack } from "@chakra-ui/react";
import { NotificationsLogo } from "../../assets/constants";
import { useEffect, useState } from "react";
import { arrayRemove, arrayUnion, collection, doc, getDocs, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { firestore } from "../../firebase/firebase";
import useAuthStore from "../../store/authStore";
import useShowToast from "../../hooks/useShowToast";
import useFollowUser from "../../hooks/useFollowUser";
import { Link } from "react-router-dom";

const AcceptedFollowBackRow = ({ user, onClose }) => {
	const { isFollowing, isRequested, isUpdating, handleFollowUser } = useFollowUser(user.uid);
	return (
		<Flex justifyContent={"space-between"} alignItems={"center"} w={"full"}>
			<Flex alignItems={"center"} gap={3}>
				<Link to={`/${user.username}`} onClick={onClose}>
					<Avatar src={user.profilePicURL} size={"md"} />
				</Link>
				<VStack spacing={0.5} alignItems={"flex-start"}>
					<Link to={`/${user.username}`} onClick={onClose}>
						<Text fontSize={14} fontWeight={"bold"}>{user.username}</Text>
					</Link>
					<Text fontSize={12} color={"gray.400"}>started following you</Text>
				</VStack>
			</Flex>
			<Button size={"xs"} bg={isFollowing || isRequested ? "whiteAlpha.200" : "blue.500"} color={"white"} _hover={{ bg: isFollowing || isRequested ? "whiteAlpha.300" : "blue.600" }} isLoading={isUpdating} onClick={handleFollowUser}>
				{isFollowing ? "Following" : isRequested ? "Requested" : "Follow Back"}
			</Button>
		</Flex>
	);
};

const Notifications = () => {
	const { isOpen, onOpen, onClose } = useDisclosure();
	const authUser = useAuthStore((state) => state.user);
	const setAuthUser = useAuthStore((state) => state.setUser);
	const showToast = useShowToast();

	const [requestIds, setRequestIds] = useState([]);
	const [requestUsers, setRequestUsers] = useState([]);
	const [acceptedUsers, setAcceptedUsers] = useState([]);
	const [activityList, setActivityList] = useState([]);
	const [isLoading, setIsLoading] = useState(false);
	const [actionLoading, setActionLoading] = useState({});

	useEffect(() => {
		if (!authUser?.uid) return;
		const userRef = doc(firestore, "users", authUser.uid);
		const unsubscribe = onSnapshot(userRef, (docSnap) => {
			if (docSnap.exists()) {
				const data = docSnap.data();
				setRequestIds(Array.isArray(data.followRequests) ? data.followRequests : []);
				const notifs = Array.isArray(data.notifications) ? [...data.notifications] : [];
				notifs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
				setActivityList(notifs);
			}
		});
		return () => unsubscribe();
	}, [authUser?.uid]);
	useEffect(() => {
		const fetchRequestUsers = async () => {
			if (!isOpen) return;
			if (requestIds.length === 0) { setRequestUsers([]); return; }
			setIsLoading(true);
			try {
				const fetched = [];
				for (let i = 0; i < requestIds.length; i += 30) {
					const q = query(collection(firestore, "users"), where("uid", "in", requestIds.slice(i, i + 30)));
					const snap = await getDocs(q);
					snap.forEach((d) => fetched.push({ id: d.id, ...d.data() }));
				}
				setRequestUsers(fetched);
			} catch (error) { console.error(error); } finally { setIsLoading(false); }
		};
		fetchRequestUsers();
	}, [isOpen, requestIds]);

	const handleAccept = async (requester) => {
		setActionLoading((prev) => ({ ...prev, [requester.uid]: "accept" }));
		try {
			await updateDoc(doc(firestore, "users", authUser.uid), {
				followRequests: arrayRemove(requester.uid),
				followers: arrayUnion(requester.uid),
			});
			await updateDoc(doc(firestore, "users", requester.uid), {
				following: arrayUnion(authUser.uid),
			});
			const currentFollowers = Array.isArray(authUser.followers) ? authUser.followers : [];
			const updatedUser = { ...authUser, followers: [...currentFollowers, requester.uid] };
			setAuthUser(updatedUser);
			localStorage.setItem("user-info", JSON.stringify(updatedUser));
			setRequestUsers((prev) => prev.filter((u) => u.uid !== requester.uid));
			if (!authUser.following?.includes(requester.uid)) {
				setAcceptedUsers((prev) => [requester, ...prev.filter((u) => u.uid !== requester.uid)]);
			}
			showToast("Success", `${requester.username} is now following you`, "success");
		} catch (error) { showToast("Error", error.message, "error"); } finally {
			setActionLoading((prev) => ({ ...prev, [requester.uid]: null }));
		}
	};

	const handleReject = async (requester) => {
		setActionLoading((prev) => ({ ...prev, [requester.uid]: "reject" }));
		try {
			await updateDoc(doc(firestore, "users", authUser.uid), { followRequests: arrayRemove(requester.uid) });
			setRequestUsers((prev) => prev.filter((u) => u.uid !== requester.uid));
			showToast("Info", "Follow request removed", "info");
		} catch (error) { showToast("Error", error.message, "error"); } finally {
			setActionLoading((prev) => ({ ...prev, [requester.uid]: null }));
		}
	};

	const handleClearActivity = async () => {
		try {
			await updateDoc(doc(firestore, "users", authUser.uid), { notifications: [] });
			setActivityList([]);
		} catch (error) { showToast("Error", error.message, "error"); }
	};

	const handleModalClose = () => {
		setAcceptedUsers([]);
		onClose();
	};

	const totalBadge = requestIds.length + activityList.length;

	return (
		<>
			<Tooltip hasArrow label={"Notifications"} placement='right' ml={1} openDelay={500} display={{ base: "block", md: "none" }}>
				<Flex alignItems={"center"} gap={4} _hover={{ bg: "whiteAlpha.400" }} borderRadius={6} p={2} w={{ base: 10, md: "full" }} justifyContent={{ base: "center", md: "flex-start" }} onClick={onOpen} position={"relative"}>
					<NotificationsLogo />
					<Box display={{ base: "none", md: "block" }}>Notifications</Box>
					{totalBadge > 0 && (
						<Badge colorScheme='red' borderRadius='full' px={2} fontSize='xs' ml='auto'>{totalBadge}</Badge>
					)}
				</Flex>
			</Tooltip>

			<Modal isOpen={isOpen} onClose={handleModalClose} motionPreset='slideInLeft'>
				<ModalOverlay />
				<ModalContent bg={"black"} border={"1px solid gray"} maxW={"440px"} color={"white"}>
					<ModalHeader borderBottom={"1px solid"} borderColor={"whiteAlpha.200"} display={"flex"} justifyContent={"space-between"} alignItems={"center"} pr={10}>
						<Text>Notifications</Text>
						{activityList.length > 0 && (
							<Button size={"xs"} variant={"ghost"} color={"blue.400"} onClick={handleClearActivity}>
								Clear All
							</Button>
						)}
					</ModalHeader>
					<ModalCloseButton />
					<ModalBody py={4} maxH={"450px"} overflowY={"auto"}>
						{isLoading ? (
							<Flex justifyContent={"center"} py={6}><Spinner /></Flex>
						) : requestUsers.length === 0 && acceptedUsers.length === 0 && activityList.length === 0 ? (
							<Text color={"gray.500"} textAlign={"center"} py={6} fontSize={"sm"}>No new notifications.</Text>
						) : (
							<VStack spacing={4} alignItems={"stretch"}>
								{requestUsers.map((reqUser) => (
									<Flex key={reqUser.uid} justifyContent={"space-between"} alignItems={"center"} w={"full"}>
										<Flex alignItems={"center"} gap={3}>
											<Link to={`/${reqUser.username}`} onClick={handleModalClose}><Avatar src={reqUser.profilePicURL} size={"md"} /></Link>
											<VStack spacing={0.5} alignItems={"flex-start"}>
												<Link to={`/${reqUser.username}`} onClick={handleModalClose}><Text fontSize={14} fontWeight={"bold"}>{reqUser.username}</Text></Link>
												<Text fontSize={12} color={"gray.400"}>requested to follow you</Text>
											</VStack>
										</Flex>
										<Flex gap={2}>
											<Button size={"xs"} bg={"blue.500"} color={"white"} _hover={{ bg: "blue.600" }} isLoading={actionLoading[reqUser.uid] === "accept"} onClick={() => handleAccept(reqUser)}>Confirm</Button>
											<Button size={"xs"} bg={"whiteAlpha.200"} color={"white"} _hover={{ bg: "whiteAlpha.300" }} isLoading={actionLoading[reqUser.uid] === "reject"} onClick={() => handleReject(reqUser)}>Delete</Button>
										</Flex>
									</Flex>
								))}

								{acceptedUsers.map((accUser) => (
									<AcceptedFollowBackRow key={accUser.uid} user={accUser} onClose={handleModalClose} />
								))}

								{activityList.map((item) => (
									<Flex key={item.id} justifyContent={"space-between"} alignItems={"center"} w={"full"} gap={3}>
										<Flex alignItems={"center"} gap={3} flex={1}>
											<Link to={`/${item.fromUsername}`} onClick={handleModalClose}>
												<Avatar src={item.fromProfilePic} size={"md"} />
											</Link>
											<Box fontSize={13}>
												<Link to={`/${item.fromUsername}`} onClick={handleModalClose}>
													<Text as={"span"} fontWeight={"bold"} mr={1}>{item.fromUsername}</Text>
												</Link>
												<Text as={"span"} color={"gray.300"}>
													{item.type === "like" ? "liked your post." : `commented: "${item.commentText}"`}
												</Text>
											</Box>
										</Flex>
										{item.postImage && (
											<Image src={item.postImage} boxSize={"42px"} objectFit={"cover"} borderRadius={"4px"} />
										)}
									</Flex>
								))}
							</VStack>
						)}
					</ModalBody>
				</ModalContent>
			</Modal>
		</>
	);
};

export default Notifications;
