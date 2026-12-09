import {
  Dropdown,
  IconButton,
  ListDivider,
  ListItemDecorator,
  Menu,
  MenuButton,
  MenuItem,
} from "@mui/joy";
import { enqueueSnackbar } from "notistack";
import { FunctionComponent, useState } from "react";
import { AiOutlineCrown } from "react-icons/ai";
import { IoRocketOutline, IoTrashOutline } from "react-icons/io5";
import { RiMore2Line } from "react-icons/ri";
import {
  IGetTeamResponse,
  IGetTeamUserResponse,
} from "../../../../api/endpoints/teams";
import ConfirmDialog from "../../../../components/ConfirmDialog/ConfirmDialog";
import { Restrict, Role } from "../../../../components/Restrict";
import { removeTeamUser } from "../../../../hooks/team.query";
import ChangeRoleDialog from "./ChangeRoleDialog";
import TransferOwnershipDialog from "./TransferOwnershipDialog";

interface MemberActionsMenuProps {
  user: IGetTeamUserResponse;
  team: IGetTeamResponse;
}

const MemberActionsMenu: FunctionComponent<MemberActionsMenuProps> = ({
  user,
  team,
}) => {
  const [openChangeRoleDialog, setOpenChangeRoleDialog] = useState(false);
  const [openTransferOwnershipDialog, setOpenTransferOwnershipDialog] =
    useState(false);
  const [openRemoveDialog, setOpenRemoveDialog] = useState(false);
  const [removing, setRemoving] = useState(false);

  const memberName = user.displayName || user.name;

  const removeUser = async () => {
    setRemoving(true);
    try {
      await removeTeamUser(team.id, user.id);
      enqueueSnackbar(`Removed ${memberName} from the team.`, {
        variant: "success",
      });
      setOpenRemoveDialog(false);
    } catch {
      enqueueSnackbar(
        `Failed to remove ${memberName} from the team.`,
        { variant: "error" },
      );
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      <Dropdown>
        <MenuButton
          slots={{ root: IconButton }}
          slotProps={{
            root: { variant: "plain", color: "neutral", size: "sm" },
          }}
          aria-label="Member actions"
          onClick={(event) => event.stopPropagation()}
        >
          <RiMore2Line />
        </MenuButton>

        <Menu
          placement="bottom-end"
          size="sm"
          sx={{ minWidth: 200 }}
          onClick={(event) => event.stopPropagation()}
        >
          <Restrict specific={Role.OWNER}>
            <MenuItem onClick={() => setOpenTransferOwnershipDialog(true)}>
              <ListItemDecorator>
                <AiOutlineCrown />
              </ListItemDecorator>
              Transfer ownership
            </MenuItem>
          </Restrict>

          <MenuItem onClick={() => setOpenChangeRoleDialog(true)}>
            <ListItemDecorator>
              <IoRocketOutline />
            </ListItemDecorator>
            Change role
          </MenuItem>

          <ListDivider />

          <MenuItem color="danger" onClick={() => setOpenRemoveDialog(true)}>
            <ListItemDecorator sx={{ color: "inherit" }}>
              <IoTrashOutline />
            </ListItemDecorator>
            Remove from team
          </MenuItem>
        </Menu>
      </Dropdown>

      <ConfirmDialog
        open={openRemoveDialog}
        title="Remove team member?"
        confirmLabel="Remove from team"
        loading={removing}
        onClose={() => setOpenRemoveDialog(false)}
        onConfirm={() => {
          void removeUser();
        }}
      >
        Are you sure you want to remove <strong>{memberName}</strong> from{" "}
        <strong>{team.displayName || team.name}</strong>? They will immediately
        lose access to this workspace across all Opsway products.
      </ConfirmDialog>

      {/* Mounted only while open so they start from the member's current state. */}
      {openChangeRoleDialog && (
        <ChangeRoleDialog
          open
          onClose={() => setOpenChangeRoleDialog(false)}
          user={user}
          team={team}
        />
      )}

      {openTransferOwnershipDialog && (
        <TransferOwnershipDialog
          open
          onClose={() => setOpenTransferOwnershipDialog(false)}
          receiver={user}
          team={team}
        />
      )}
    </>
  );
};

export default MemberActionsMenu;
