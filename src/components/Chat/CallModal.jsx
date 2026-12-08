import { Avatar, Box, Flex, IconButton, Modal, ModalBody, ModalContent, ModalOverlay, Text, VStack } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, setDoc, updateDoc } from "firebase/firestore";
import { firestore } from "../../firebase/firebase";
import { BsCameraVideo, BsCameraVideoOff, BsMic, BsMicMute, BsTelephoneX } from "react-icons/bs";
import useShowToast from "../../hooks/useShowToast";

const servers = {
	iceServers: [{ urls: ["stun:https://google.com", "stun:https://google.com"] }],
};

const CallModal = ({ isOpen, onClose, callId, callType, isCaller, otherUser, authUser }) => {
	const showToast = useShowToast();
	const [status, setStatus] = useState(isCaller ? "Calling..." : "Connecting...");
	const [isMuted, setIsMuted] = useState(false);
	const [isCamOff, setIsCamOff] = useState(callType === "audio");

	const localVideoRef = useRef(null);
	const remoteVideoRef = useRef(null);
	const pcRef = useRef(null);
	const localStreamRef = useRef(null);

	const cleanupCall = async (deleteDocFlag = true) => {
		if (localStreamRef.current) {
			localStreamRef.current.getTracks().forEach((track) => track.stop());
			localStreamRef.current = null;
		}
		if (pcRef.current) {
			pcRef.current.close();
			pcRef.current = null;
		}
		if (deleteDocFlag && callId) {
			try {
				const callDocRef = doc(firestore, "calls", callId);
				const offerCandidates = await getDocs(collection(callDocRef, "offerCandidates"));
				offerCandidates.forEach((d) => deleteDoc(d.ref));
				const answerCandidates = await getDocs(collection(callDocRef, "answerCandidates"));
				answerCandidates.forEach((d) => deleteDoc(d.ref));
				await deleteDoc(callDocRef);
			} catch (e) {
				console.error(e);
			}
		}
	};
	useEffect(() => {
		if (!isOpen || !callId) return;
		let unsubscribeCall = () => {};
		let unsubscribeCandidates = () => {};

		const startWebRTC = async () => {
			try {
				const stream = await navigator.mediaDevices.getUserMedia({
					video: callType === "video",
					audio: true,
				});
				localStreamRef.current = stream;
				if (localVideoRef.current && callType === "video") {
					localVideoRef.current.srcObject = stream;
				}

				const pc = new RTCPeerConnection(servers);
				pcRef.current = pc;

				stream.getTracks().forEach((track) => pc.addTrack(track, stream));

				const remoteStream = new MediaStream();
				pc.ontrack = (event) => {
					event.streams[0].getTracks().forEach((track) => remoteStream.addTrack(track));
					if (remoteVideoRef.current) {
						remoteVideoRef.current.srcObject = remoteStream;
					}
					setStatus("Connected");
				};

				const callDocRef = doc(firestore, "calls", callId);
				const offerCandidates = collection(callDocRef, "offerCandidates");
				const answerCandidates = collection(callDocRef, "answerCandidates");

				if (isCaller) {
					pc.onicecandidate = (event) => {
						if (event.candidate) addDoc(offerCandidates, event.candidate.toJSON());
					};

					const offerDescription = await pc.createOffer();
					await pc.setLocalDescription(offerDescription);

					await setDoc(callDocRef, {
						callerId: authUser.uid,
						callerName: authUser.username,
						callerPic: authUser.profilePicURL || "",
						receiverId: otherUser.uid,
						callType,
						status: "ringing",
						offer: { sdp: offerDescription.sdp, type: offerDescription.type },
						createdAt: Date.now(),
					});

					unsubscribeCall = onSnapshot(callDocRef, async (snapshot) => {
						const data = snapshot.data();
						if (!data || data.status === "ended") {
							await cleanupCall(false);
							onClose();
							return;
						}
						if (!pc.currentRemoteDescription && data.answer) {
							const answerDescription = new RTCSessionDescription(data.answer);
							await pc.setRemoteDescription(answerDescription);
							setStatus("Connected");
						}
					});

					unsubscribeCandidates = onSnapshot(answerCandidates, (snapshot) => {
						snapshot.docChanges().forEach((change) => {
							if (change.type === "added") {
								pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
							}
						});
					});
				} else {
					pc.onicecandidate = (event) => {
						if (event.candidate) addDoc(answerCandidates, event.candidate.toJSON());
					};

					const callSnap = await getDoc(callDocRef);
					const callData = callSnap.data();
					if (!callData?.offer) return;

					await pc.setRemoteDescription(new RTCSessionDescription(callData.offer));
					const answerDescription = await pc.createAnswer();
					await pc.setLocalDescription(answerDescription);

					await updateDoc(callDocRef, {
						status: "connected",
						answer: { type: answerDescription.type, sdp: answerDescription.sdp },
					});

					unsubscribeCall = onSnapshot(callDocRef, async (snapshot) => {
						const data = snapshot.data();
						if (!data || data.status === "ended") {
							await cleanupCall(false);
							onClose();
						}
					});

					unsubscribeCandidates = onSnapshot(offerCandidates, (snapshot) => {
						snapshot.docChanges().forEach((change) => {
							if (change.type === "added") {
								pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
							}
						});
					});
				}
			} catch (err) {
				showToast("Call Error", err.message || "Could not access mic/camera", "error");
				await cleanupCall(true);
				onClose();
			}
		};

		startWebRTC();

		return () => {
			unsubscribeCall();
			unsubscribeCandidates();
		};
	}, [isOpen, callId]);

	const handleEndCall = async () => {
		try {
			await updateDoc(doc(firestore, "calls", callId), { status: "ended" });
		} catch (e) {}
		await cleanupCall(true);
		onClose();
	};

	const toggleMute = () => {
		const audioTrack = localStreamRef.current?.getAudioTracks()[0];
		if (audioTrack) {
			audioTrack.enabled = !audioTrack.enabled;
			setIsMuted(!audioTrack.enabled);
		}
	};

	const toggleCamera = () => {
		const videoTrack = localStreamRef.current?.getVideoTracks()[0];
		if (videoTrack) {
			videoTrack.enabled = !videoTrack.enabled;
			setIsCamOff(!videoTrack.enabled);
		}
	};

	return (
		<Modal isOpen={isOpen} onClose={handleEndCall} isCentered size={callType === "video" ? "xl" : "sm"} closeOnOverlayClick={false}>
			<ModalOverlay bg={"blackAlpha.800"} />
			<ModalContent bg={"gray.900"} border={"1px solid"} borderColor={"whiteAlpha.300"} color={"white"} overflow={"hidden"}>
				<ModalBody p={6}>
					<VStack spacing={4}>
						{callType === "video" ? (
							<Box position={"relative"} w={"full"} h={"360px"} bg={"black"} borderRadius={"lg"} overflow={"hidden"}>
								<video ref={remoteVideoRef} autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
								<Box position={"absolute"} bottom={3} right={3} w={"110px"} h={"150px"} bg={"gray.800"} borderRadius={"md"} overflow={"hidden"} border={"1px solid white"}>
									<video ref={localVideoRef} autoPlay muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
								</Box>
								{status !== "Connected" && (
									<Flex position={"absolute"} inset={0} bg={"blackAlpha.700"} align={"center"} justify={"center"} direction={"column"} gap={2}>
										<Avatar src={otherUser?.profilePicURL} size={"xl"} />
										<Text fontWeight={"bold"}>{otherUser?.username}</Text>
										<Text fontSize={"sm"} color={"gray.300"}>{status}</Text>
									</Flex>
								)}
							</Box>
						) : (
							<VStack py={6} spacing={3}>
								<audio ref={remoteVideoRef} autoPlay />
								<Avatar src={otherUser?.profilePicURL} size={"2xl"} />
								<Text fontSize={"xl"} fontWeight={"bold"}>{otherUser?.username}</Text>
								<Text fontSize={"sm"} color={"blue.300"}>{status}</Text>
							</VStack>
						)}

						<Flex gap={4} pt={2}>
							<IconButton
								icon={isMuted ? <BsMicMute size={20} /> : <BsMic size={20} />}
								onClick={toggleMute}
								borderRadius={"full"}
								size={"lg"}
								bg={isMuted ? "red.500" : "whiteAlpha.200"}
								aria-label='Mute'
							/>
							{callType === "video" && (
								<IconButton
									icon={isCamOff ? <BsCameraVideoOff size={20} /> : <BsCameraVideo size={20} />}
									onClick={toggleCamera}
									borderRadius={"full"}
									size={"lg"}
									bg={isCamOff ? "red.500" : "whiteAlpha.200"}
									aria-label='Camera'
								/>
							)}
							<IconButton
								icon={<BsTelephoneX size={20} />}
								onClick={handleEndCall}
								borderRadius={"full"}
								size={"lg"}
								colorScheme='red'
								aria-label='End Call'
							/>
						</Flex>
					</VStack>
				</ModalBody>
			</ModalContent>
		</Modal>
	);
};

export default CallModal;
