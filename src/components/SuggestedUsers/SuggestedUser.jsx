import { Avatar, Box, Button, Flex, VStack } from "@chakra-ui/react";
import useFollowUser from "../../hooks/useFollowUser";
import useAuthStore from "../../store/authStore";
import { Link } from "react-router-dom";

const SuggestedUser = ({ user }) => {
	const { isFollowing, isRequested, isUpdating, handleFollowUser } = useFollowUser(user?.uid);
	const authUser = useAuthStore((state) => state.user);

	if (!user) return null;

	const followersCount = Array.isArray(user.followers) ? user.followers.length : 0;

	return (
		<Flex justifyContent={"space-between"} alignItems={"center"} w={"full"}>
			<Flex alignItems={"center"} gap={2}>
				<Link to={`/${user.username}`}>
					<Avatar src={user.profilePicURL} size={"md"} />
				</Link>
				<VStack spacing={1} alignItems={"flex-start"}>
					<Link to={`/${user.username}`}>
						<Box fontSize={12} fontWeight={"bold"}>
							{user.username}
						</Box>
					</Link>
					<Box fontSize={11} color={"gray.500"}>
						{followersCount} followers
					</Box>
				</VStack>
			</Flex>
			{authUser && authUser.uid !== user.uid && (
				<Button
					fontSize={13}
					bg={"transparent"}
					p={0}
					h={"max-content"}
					fontWeight={"medium"}
					color={isRequested ? "gray.400" : "blue.400"}
					cursor={"pointer"}
					_hover={{ color: "white" }}
					onClick={handleFollowUser}
					isLoading={isUpdating}
				>
					{isFollowing ? "Unfollow" : isRequested ? "Requested" : "Follow"}
				</Button>
			)}
		</Flex>
	);
};

export default SuggestedUser;
